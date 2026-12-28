package io.github.oktylab.portion;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * The page's side of the home-screen widget (src/page/native/widget.ts): the app hands over the few
 * texts the widget shows, already in the person's language and units. The widget never opens the diary.
 */
@CapacitorPlugin(name = "Widget")
public class WidgetPlugin extends Plugin {

    /** show({ until, day: { big, word, line }, next: { big, word, line }, add, scan }) */
    @PluginMethod
    public void show(PluginCall call) {
        DayWidget.keep(getContext(), call.getData());
        call.resolve();
    }

    /** What a button of the widget opened the app for: { path } once, then {}. */
    @PluginMethod
    public void opened(PluginCall call) {
        JSObject r = new JSObject();
        String path = MainActivity.takePath();
        if (path != null) r.put("path", path);
        call.resolve(r);
    }
}
