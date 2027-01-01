package io.github.oktylab.gramiette;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import androidx.core.app.ShareCompat;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
@CapacitorPlugin(name = "Files")
public class FilesPlugin extends Plugin {

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private Draft draft() {
        return new Draft(getContext(), "export.part");
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @PluginMethod
    public void begin(PluginCall call) {
        try {
            draft().begin();
            call.resolve();
        } catch (IOException e) {
            call.reject("The file could not be saved", "failed", e);
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @PluginMethod
    public void append(PluginCall call) {
        try {
            draft().append(call.getString("data", ""));
            call.resolve();
        } catch (IOException | RuntimeException e) {
            call.reject("The file could not be saved", "failed", e);
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @PluginMethod
    public void finish(PluginCall call) {
        try {
            keepOnly(getContext(), draft(), call.getString("name", ""));
            call.resolve();
        } catch (IOException e) {
            call.reject("The file could not be saved", "failed", e);
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @PluginMethod
    public void share(PluginCall call) {
        try {
            File file = made(call);
            Uri given = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
            open(new ShareCompat.IntentBuilder(getActivity()).setType(mimeOf(call)).setStream(given).setChooserTitle(file.getName()));
            call.resolve();
        } catch (RuntimeException e) {
            call.reject("The file could not be shared", "failed", e);
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @PluginMethod
    public void save(PluginCall call) {
        Intent place = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(mimeOf(call))
            .putExtra(Intent.EXTRA_TITLE, made(call).getName());
        try {
            startActivityForResult(call, place, "placeChosen");
        } catch (RuntimeException e) {
            call.reject("The file could not be saved", "failed", e);
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @ActivityCallback
    private void placeChosen(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Uri place = result.getData() == null ? null : result.getData().getData();
        if (result.getResultCode() != Activity.RESULT_OK || place == null) {
            call.resolve(new JSObject().put("saved", false));
            return;
        }
        execute(() -> {
            try {
                copy(made(call), place);
                call.resolve(new JSObject().put("saved", true));
            } catch (IOException | RuntimeException e) {
                call.reject("The file could not be saved", "failed", e);
            }
        });
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void copy(File file, Uri place) throws IOException {
        try (InputStream in = new FileInputStream(file); OutputStream out = getContext().getContentResolver().openOutputStream(place, "wt")) {
            if (out == null) throw new IOException("the place cannot be written to");
            byte[] piece = new byte[64 * 1024];
            for (int count = in.read(piece); count >= 0; count = in.read(piece)) out.write(piece, 0, count);
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private File made(PluginCall call) {
        return new File(folder(getContext()), fileName(call.getString("name", "")));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static String mimeOf(PluginCall call) {
        return call.getString("mime", "application/octet-stream");
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @PluginMethod
    public void text(PluginCall call) {
        String text = call.getString("text", "");
        if (text.isEmpty()) {
            call.reject("no text", "invalid");
            return;
        }
        String title = call.getString("title", "");
        ShareCompat.IntentBuilder sheet = new ShareCompat.IntentBuilder(getActivity())
            .setType("text/plain")
            .setText(text)
            .setChooserTitle(title);
        if (!title.isEmpty()) sheet.setSubject(title);
        try {
            open(sheet);
            call.resolve(new JSObject().put("shared", true));
        } catch (RuntimeException e) {
            call.reject("The text could not be shared", "failed", e);
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void open(ShareCompat.IntentBuilder sheet) {
        getActivity().startActivity(sheet.createChooserIntent());
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    static File keepOnly(Context context, Draft draft, String wanted) throws IOException {
        File folder = folder(context);
        folder.mkdirs();
        File[] earlier = folder.listFiles();
        if (earlier == null) throw new IOException("no folder for exports");
        for (File file : earlier) file.delete();
        File file = new File(folder, fileName(wanted));
        if (!draft.file.renameTo(file)) throw new IOException("nothing to export");
        return file;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static File folder(Context context) {
        return new File(context.getCacheDir(), "exports");
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    static String fileName(String wanted) {
        String name = wanted.replaceAll("[^a-zA-Z0-9_.-]", "_");
        return name.isEmpty() || name.charAt(0) == '.' ? "gramiette-export" : name;
    }
}
