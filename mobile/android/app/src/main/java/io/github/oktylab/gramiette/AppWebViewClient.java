package io.github.oktylab.gramiette;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebViewClient;
import java.io.IOException;
import java.io.InputStream;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class AppWebViewClient extends BridgeWebViewClient {
    private final String host;
    private final PageFiles files;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    AppWebViewClient(Bridge bridge) {
        super(bridge);
        host = Uri.parse(bridge.getLocalUrl()).getHost();
        AssetManager assets = bridge.getContext().getAssets();
        files = new PageFiles((path) -> isAsset(assets, "public" + path));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @Override
    public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
        Uri url = request.getUrl();
        String path = url.getPath();
        boolean isOurs = path != null && url.getHost() != null && url.getHost().equals(host) && request.getMethod().equals("GET");
        if (!isOurs) return super.shouldInterceptRequest(view, request);
        String file = files.forAddress(path);
        return super.shouldInterceptRequest(view, file.equals(path) ? request : new FileRequest(request, file));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static boolean isAsset(AssetManager assets, String name) {
        try (InputStream file = assets.open(name)) {
            return true;
        } catch (IOException e) {
            return false;
        }
    }
}
