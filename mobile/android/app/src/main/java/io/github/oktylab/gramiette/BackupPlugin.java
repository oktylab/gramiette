package io.github.oktylab.gramiette;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.UriPermission;
import android.database.Cursor;
import android.net.Uri;
import android.provider.DocumentsContract;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.FileInputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
@CapacitorPlugin(name = "Backup")
public class BackupPlugin extends Plugin {
    private static final int ACCESS = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
    private static final String FOLDER = "folder";
    private static final String WRITTEN = "written";

    private final ExecutorService worker = Executors.newSingleThreadExecutor();

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static class Failed extends Exception {
        final String code;

        Failed(String code) {
            super(code);
            this.code = code;
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private interface Job {
        void run() throws Exception;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void work(PluginCall call, Job job) {
        worker.execute(() -> {
            try {
                job.run();
            } catch (Failed e) {
                call.reject(e.code, e.code);
            } catch (SecurityException e) {
                call.reject("folder_gone", "folder_gone");
            } catch (Exception e) {
                boolean full = String.valueOf(e.getMessage()).contains("ENOSPC");
                call.reject(full ? "full" : "failed", full ? "full" : "failed");
            }
        });
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private SharedPreferences prefs() {
        return getContext().getSharedPreferences("backup_folder", Context.MODE_PRIVATE);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private ContentResolver files() {
        return getContext().getContentResolver();
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private Draft draft() {
        return new Draft(getContext(), "backup.part");
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private Uri tree() throws Failed {
        String s = prefs().getString(FOLDER, null);
        if (s == null) throw new Failed("no_folder");
        return Uri.parse(s);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static Uri rootOf(Uri tree) {
        return DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private String nameOf(Uri tree) throws Failed {
        boolean allowed = false;
        for (UriPermission p : files().getPersistedUriPermissions()) allowed |= p.getUri().equals(tree) && p.isWritePermission();
        if (!allowed) throw new Failed("folder_gone");
        try (Cursor c = files().query(rootOf(tree), new String[] { DocumentsContract.Document.COLUMN_DISPLAY_NAME }, null, null, null)) {
            if (c == null || !c.moveToFirst()) throw new Failed("folder_gone");
            return c.getString(0);
        } catch (IllegalArgumentException | SecurityException e) {
            throw new Failed("folder_gone");
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @PluginMethod
    public void folder(PluginCall call) {
        work(call, () -> {
            JSObject r = new JSObject();
            if (prefs().getString(FOLDER, null) != null) r.put("name", nameOf(tree()));
            call.resolve(r);
        });
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @PluginMethod
    public void pick(PluginCall call) {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).addFlags(ACCESS | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        try {
            startActivityForResult(call, i, "picked");
        } catch (android.content.ActivityNotFoundException e) {
            call.reject("no_picker", "no_picker");
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @ActivityCallback
    private void picked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Uri tree = result.getResultCode() == Activity.RESULT_OK && result.getData() != null ? result.getData().getData() : null;
        if (tree == null) {
            call.resolve(new JSObject());
            return;
        }
        work(call, () -> {
            files().takePersistableUriPermission(tree, ACCESS);
            String name = nameOf(tree);
            String before = prefs().getString(FOLDER, null);
            if (before != null && !before.equals(tree.toString())) release(Uri.parse(before));
            SharedPreferences.Editor e = prefs().edit().putString(FOLDER, tree.toString());
            if (!tree.toString().equals(before)) e.remove(WRITTEN);
            e.commit();
            call.resolve(new JSObject().put("name", name));
        });
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void release(Uri tree) {
        try {
            files().releasePersistableUriPermission(tree, ACCESS);
        } catch (SecurityException e) {
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @PluginMethod
    public void forget(PluginCall call) {
        work(call, () -> {
            String s = prefs().getString(FOLDER, null);
            if (s != null) release(Uri.parse(s));
            prefs().edit().clear().commit();
            call.resolve();
        });
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @PluginMethod
    public void begin(PluginCall call) {
        work(call, () -> {
            draft().begin();
            call.resolve();
        });
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @PluginMethod
    public void append(PluginCall call) {
        String data = call.getString("data", "");
        work(call, () -> {
            draft().append(data);
            call.resolve();
        });
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @PluginMethod
    public void finish(PluginCall call) {
        String name = BackupCopy.fileName(call.getString("name", ""));
        work(call, () -> {
            if (name.isEmpty() || draft().file.length() == 0) throw new Failed("failed");
            Uri tree = tree();
            nameOf(tree);
            Uri doc = DocumentsContract.createDocument(files(), rootOf(tree), "application/octet-stream", name);
            if (doc == null) throw new Failed("failed");
            boolean whole = false;
            try {
                BackupCopy sent, there;
                try (InputStream in = new FileInputStream(draft().file); OutputStream out = files().openOutputStream(doc, "w")) {
                    if (out == null) throw new Failed("failed");
                    sent = BackupCopy.pass(in, out);
                    out.flush();
                }
                try (InputStream in = files().openInputStream(doc)) {
                    if (in == null) throw new Failed("failed");
                    there = BackupCopy.pass(in, null);
                }
                whole = sent.isSameAs(there);
                if (!whole) throw new Failed("failed");
                List<String> list = written();
                list.add(doc.toString());
                keep(list);
                call.resolve(new JSObject().put("name", name).put("bytes", sent.bytes));
            } finally {
                draft().file.delete();
                if (!whole) remove(doc);
            }
        });
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private List<String> written() throws JSONException {
        JSONArray a = new JSONArray(prefs().getString(WRITTEN, "[]"));
        List<String> list = new ArrayList<>();
        for (int i = 0; i < a.length(); i++) list.add(a.getJSONObject(i).getString("uri"));
        return list;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void keep(List<String> list) throws JSONException {
        JSONArray a = new JSONArray();
        for (String uri : list) a.put(new JSONObject().put("uri", uri));
        prefs().edit().putString(WRITTEN, a.toString()).commit();
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private boolean remove(Uri doc) {
        try {
            return DocumentsContract.deleteDocument(files(), doc);
        } catch (java.io.FileNotFoundException | IllegalArgumentException e) {
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @PluginMethod
    public void prune(PluginCall call) {
        int most = call.getInt("keep", 7);
        work(call, () -> {
            nameOf(tree());
            List<String> list = written();
            List<String> left = BackupCopy.prune(list, most, (uri) -> remove(Uri.parse(uri)));
            keep(left);
            call.resolve(new JSObject().put("deleted", list.size() - left.size()));
        });
    }
}
