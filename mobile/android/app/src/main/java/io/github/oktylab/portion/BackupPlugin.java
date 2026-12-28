package io.github.oktylab.portion;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.UriPermission;
import android.database.Cursor;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.zip.CRC32;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Backups into a folder the person picked once (src/page/native/autoBackup.ts decides when). Android
 * keeps the permission for that one folder; the app sees nothing else.
 *
 *   folder()            { name } of the folder, {} when none is picked; rejects "folder_gone"
 *   pick()              Android's folder picker; { name }, or {} when it was closed
 *   forget()            gives the permission back; the files stay
 *   begin()             a new file, first in the app's own cache
 *   append({ data })    a piece of it, base64
 *   finish({ name })    copies it into the folder, reads it back and compares; { name, bytes }
 *   prune({ keep })     deletes the oldest of the files this app wrote there; { deleted }
 *
 * Only files in the list below are ever deleted: each was made by finish() and is known by its own
 * address, not by its name.
 */
@CapacitorPlugin(name = "Backup")
public class BackupPlugin extends Plugin {

    private static final int ACCESS = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
    private static final String FOLDER = "folder";
    private static final String WRITTEN = "written";

    // one at a time and in order: begin, append, finish
    private final ExecutorService worker = Executors.newSingleThreadExecutor();

    /** What went wrong, as the page knows it. */
    private static class Failed extends Exception {
        final String code;

        Failed(String code) {
            super(code);
            this.code = code;
        }
    }

    private interface Job {
        void run() throws Exception;
    }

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

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences("backup_folder", Context.MODE_PRIVATE);
    }

    private ContentResolver files() {
        return getContext().getContentResolver();
    }

    private File draft() {
        return new File(getContext().getCacheDir(), "backup.part");
    }

    private Uri tree() throws Failed {
        String s = prefs().getString(FOLDER, null);
        if (s == null) throw new Failed("no_folder");
        return Uri.parse(s);
    }

    private static Uri rootOf(Uri tree) {
        return DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree));
    }

    /** The folder's name, or "folder_gone": deleted, on a card that was taken out, or no longer allowed. */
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

    @PluginMethod
    public void folder(PluginCall call) {
        work(call, () -> {
            JSObject r = new JSObject();
            if (prefs().getString(FOLDER, null) != null) r.put("name", nameOf(tree()));
            call.resolve(r);
        });
    }

    @PluginMethod
    public void pick(PluginCall call) {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).addFlags(ACCESS | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        try {
            startActivityForResult(call, i, "picked");
        } catch (android.content.ActivityNotFoundException e) {
            call.reject("no_picker", "no_picker");
        }
    }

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
            // the files in the folder before stay there, and are not this folder's to delete
            if (!tree.toString().equals(before)) e.remove(WRITTEN);
            e.commit();
            call.resolve(new JSObject().put("name", name));
        });
    }

    private void release(Uri tree) {
        try {
            files().releasePersistableUriPermission(tree, ACCESS);
        } catch (SecurityException e) {
            // it was gone already
        }
    }

    @PluginMethod
    public void forget(PluginCall call) {
        work(call, () -> {
            String s = prefs().getString(FOLDER, null);
            if (s != null) release(Uri.parse(s));
            prefs().edit().clear().commit();
            call.resolve();
        });
    }

    @PluginMethod
    public void begin(PluginCall call) {
        work(call, () -> {
            new FileOutputStream(draft()).close();
            call.resolve();
        });
    }

    @PluginMethod
    public void append(PluginCall call) {
        String data = call.getString("data", "");
        work(call, () -> {
            try (FileOutputStream out = new FileOutputStream(draft(), true)) {
                out.write(Base64.decode(data, Base64.DEFAULT));
            }
            call.resolve();
        });
    }

    /** Copies (out may be null) and returns length and checksum of what went through. */
    private static long[] pass(InputStream in, OutputStream out) throws IOException {
        CRC32 sum = new CRC32();
        byte[] b = new byte[1 << 16];
        long n = 0;
        for (int k; (k = in.read(b)) > 0; n += k) {
            sum.update(b, 0, k);
            if (out != null) out.write(b, 0, k);
        }
        return new long[] { n, sum.getValue() };
    }

    @PluginMethod
    public void finish(PluginCall call) {
        String name = call.getString("name", "").replaceAll("[^A-Za-z0-9._-]", "_");
        work(call, () -> {
            if (name.isEmpty() || draft().length() == 0) throw new Failed("failed");
            Uri tree = tree();
            nameOf(tree);
            Uri doc = DocumentsContract.createDocument(files(), rootOf(tree), "application/octet-stream", name);
            if (doc == null) throw new Failed("failed");
            boolean whole = false;
            try {
                long[] sent, there;
                try (InputStream in = new FileInputStream(draft()); OutputStream out = files().openOutputStream(doc, "w")) {
                    if (out == null) throw new Failed("failed");
                    sent = pass(in, out);
                    out.flush();
                }
                try (InputStream in = files().openInputStream(doc)) {
                    if (in == null) throw new Failed("failed");
                    there = pass(in, null);
                }
                whole = sent[0] == there[0] && sent[1] == there[1];
                if (!whole) throw new Failed("failed");
                List<JSONObject> list = written();
                list.add(new JSONObject().put("uri", doc.toString()).put("at", System.currentTimeMillis()));
                keep(list);
                call.resolve(new JSObject().put("name", name).put("bytes", sent[0]));
            } finally {
                draft().delete();
                // half a backup looks like a whole one in a file list
                if (!whole) remove(doc);
            }
        });
    }

    private List<JSONObject> written() throws JSONException {
        JSONArray a = new JSONArray(prefs().getString(WRITTEN, "[]"));
        List<JSONObject> list = new ArrayList<>();
        for (int i = 0; i < a.length(); i++) list.add(a.getJSONObject(i));
        list.sort((x, y) -> Long.compare(x.optLong("at"), y.optLong("at")));
        return list;
    }

    private void keep(List<JSONObject> list) {
        prefs().edit().putString(WRITTEN, new JSONArray(list).toString()).commit();
    }

    /** true when the file is not there any more, whoever deleted it. */
    private boolean remove(Uri doc) {
        try {
            return DocumentsContract.deleteDocument(files(), doc);
        } catch (java.io.FileNotFoundException | IllegalArgumentException e) {
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    @PluginMethod
    public void prune(PluginCall call) {
        int most = Math.max(1, call.getInt("keep", 7));
        work(call, () -> {
            nameOf(tree());
            List<JSONObject> list = written();
            List<JSONObject> left = new ArrayList<>();
            int deleted = 0;
            for (int i = 0; i < list.size(); i++) {
                boolean old = i < list.size() - most;
                if (old && remove(Uri.parse(list.get(i).getString("uri")))) deleted++;
                else left.add(list.get(i));
            }
            keep(left);
            call.resolve(new JSObject().put("deleted", deleted));
        });
    }
}
