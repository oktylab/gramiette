package io.github.oktylab.portion;

import android.net.Uri;
import android.webkit.WebResourceRequest;
import java.util.Map;

/** What the web view asked for, under the address of the file that answers it. */
final class FileRequest implements WebResourceRequest {

    private final WebResourceRequest asked;
    private final Uri file;

    FileRequest(WebResourceRequest asked, String path) {
        this.asked = asked;
        this.file = asked.getUrl().buildUpon().path(path).build();
    }

    @Override
    public Uri getUrl() {
        return file;
    }

    @Override
    public String getMethod() {
        return asked.getMethod();
    }

    @Override
    public Map<String, String> getRequestHeaders() {
        return asked.getRequestHeaders();
    }

    @Override
    public boolean isForMainFrame() {
        return asked.isForMainFrame();
    }

    @Override
    public boolean isRedirect() {
        return asked.isRedirect();
    }

    @Override
    public boolean hasGesture() {
        return asked.hasGesture();
    }
}
