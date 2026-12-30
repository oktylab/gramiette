package io.github.oktylab.portion;

import android.net.Uri;
import android.util.Base64;
import androidx.core.app.ShareCompat;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;

/**
 * Hands something to Android's share sheet, from where the person sends or stores it
 * (src/page/native/saveFile.ts, shareText.ts).
 *
 *   begin()                 a new file, first in the app's own cache
 *   append({ data })        a piece of it, base64
 *   save({ name, mime })    shares the file those pieces made
 *   text({ title, text })   plain text
 *
 * The last two answer { shared: true } once the sheet is open.
 */
@CapacitorPlugin(name = "Files")
public class FilesPlugin extends Plugin {

    private static final String NAMELESS = "gramiette-export";

    private File draft() {
        return new File(getContext().getCacheDir(), "export.part");
    }

    @PluginMethod
    public void begin(PluginCall call) {
        try {
            new FileOutputStream(draft()).close();
            call.resolve();
        } catch (IOException e) {
            call.reject("The file could not be saved", "failed", e);
        }
    }

    @PluginMethod
    public void append(PluginCall call) {
        try (OutputStream out = new FileOutputStream(draft(), true)) {
            out.write(Base64.decode(call.getString("data", ""), Base64.DEFAULT));
            call.resolve();
        } catch (IOException | RuntimeException e) {
            call.reject("The file could not be saved", "failed", e);
        }
    }

    @PluginMethod
    public void save(PluginCall call) {
        String name = fileName(call.getString("name", ""));
        try {
            Uri file = keepOnly(name);
            open(new ShareCompat.IntentBuilder(getActivity())
                .setType(call.getString("mime", "application/octet-stream"))
                .setStream(file)
                .setChooserTitle(name));
            call.resolve(new JSObject().put("shared", true));
        } catch (IOException | RuntimeException e) {
            call.reject("The file could not be saved", "failed", e);
        }
    }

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
            // a text longer than Android passes from one app to another
            call.reject("The text could not be shared", "failed", e);
        }
    }

    private void open(ShareCompat.IntentBuilder sheet) {
        getActivity().startActivity(sheet.createChooserIntent());
    }

    /** Puts the finished file where other apps may read it (res/xml/file_paths.xml). The one shared before it goes. */
    private Uri keepOnly(String name) throws IOException {
        File folder = new File(getContext().getCacheDir(), "exports");
        folder.mkdirs();
        File[] earlier = folder.listFiles();
        if (earlier == null) throw new IOException("no folder for exports");
        for (File file : earlier) file.delete();
        File file = new File(folder, name);
        if (!draft().renameTo(file)) throw new IOException("nothing to export");
        return FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
    }

    /** Safe as the name of a file: no folders in it, and nothing hidden. */
    static String fileName(String wanted) {
        String name = wanted.replaceAll("[^a-zA-Z0-9_.-]", "_");
        return name.isEmpty() || name.charAt(0) == '.' ? NAMELESS : name;
    }
}
