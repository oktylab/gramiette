package io.github.oktylab.gramiette;

import android.content.Intent;
import android.content.pm.PackageManager;
import android.util.Base64;
import android.view.ViewTreeObserver;
import android.webkit.WebView;
import androidx.activity.result.ActivityResult;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.DataInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import org.json.JSONException;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
@CapacitorPlugin(name = "BarcodeScanner")
public class ScanPlugin extends Plugin {
    private static final List<String> FOOD_CODES = Arrays.asList("EAN_13", "EAN_8", "UPC_A", "UPC_E");

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @PluginMethod
    public void isSupported(PluginCall call) {
        boolean hasCamera = getContext().getPackageManager().hasSystemFeature(PackageManager.FEATURE_CAMERA_ANY);
        call.resolve(new JSObject().put("supported", hasCamera));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @PluginMethod
    public void scan(PluginCall call) {
        Intent scanner = camera(call).putStringArrayListExtra(ScanActivity.FORMATS, formatsFor(call));
        String type = call.getObject("labels", new JSObject()).getString("type");
        if (type != null) scanner.putExtra(ScanActivity.TYPE_LABEL, type);
        startActivityForResult(call, scanner, "scanned");
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @PluginMethod
    public void photo(PluginCall call) {
        String shutter = call.getObject("labels", new JSObject()).getString("shutter", "");
        startActivityForResult(call, camera(call).putExtra(ScanActivity.SHUTTER_LABEL, shutter), "photographed");
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @PluginMethod
    public void showKeys(PluginCall call) {
        WebView page = bridge.getWebView();
        page.post(() -> {
            if (page.hasWindowFocus()) {
                openKeys(page);
                return;
            }
            page.getViewTreeObserver().addOnWindowFocusChangeListener(new ViewTreeObserver.OnWindowFocusChangeListener() {
                @Override
                public void onWindowFocusChanged(boolean hasFocus) {
                    if (!hasFocus) return;
                    page.getViewTreeObserver().removeOnWindowFocusChangeListener(this);
                    page.post(() -> openKeys(page));
                }
            });
        });
        call.resolve();
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void openKeys(WebView page) {
        page.requestFocus();
        WindowCompat.getInsetsController(getActivity().getWindow(), page).show(WindowInsetsCompat.Type.ime());
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @ActivityCallback
    private void scanned(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent answer = result.getData() == null ? new Intent() : result.getData();
        if (answer.getBooleanExtra(ScanActivity.WANTS_TO_TYPE, false)) {
            call.resolve(new JSObject().put("wantsToType", true));
            return;
        }
        String code = answer.getStringExtra(ScanActivity.CODE);
        if (code == null) {
            refuse(call, answer);
            return;
        }
        JSObject barcode = new JSObject()
            .put("rawValue", code)
            .put("displayValue", code)
            .put("format", answer.getStringExtra(ScanActivity.FORMAT));
        call.resolve(new JSObject().put("barcodes", new JSArray().put(barcode)));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @ActivityCallback
    private void photographed(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent answer = result.getData() == null ? new Intent() : result.getData();
        String path = answer.getStringExtra(ScanActivity.PHOTO);
        if (path == null) {
            refuse(call, answer);
            return;
        }
        File photo = new File(path);
        try (DataInputStream in = new DataInputStream(new FileInputStream(photo))) {
            byte[] bytes = new byte[(int) photo.length()];
            in.readFully(bytes);
            call.resolve(new JSObject().put("data", Base64.encodeToString(bytes, Base64.NO_WRAP)));
        } catch (IOException e) {
            call.reject("photo not read", e);
        } finally {
            photo.delete();
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private Intent camera(PluginCall call) {
        JSObject labels = call.getObject("labels", new JSObject());
        return new Intent(getContext(), ScanActivity.class)
            .putExtra(ScanActivity.LIGHT_LABEL, labels.getString("light"))
            .putExtra(ScanActivity.TURN_LABEL, labels.getString("turn"));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static void refuse(PluginCall call, Intent answer) {
        String problem = answer.getStringExtra(ScanActivity.PROBLEM);
        call.reject(problem == null ? "scan canceled" : problem);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static ArrayList<String> formatsFor(PluginCall call) {
        ArrayList<String> formats = new ArrayList<>(FOOD_CODES);
        try {
            formats.retainAll(call.getArray("formats", new JSArray()).toList());
        } catch (JSONException e) {
            formats.clear();
        }
        return formats.isEmpty() ? new ArrayList<>(FOOD_CODES) : formats;
    }
}
