package io.github.oktylab.portion;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "Widget")
public class WidgetPlugin extends Plugin {
    @PluginMethod
    public void show(PluginCall call) {
        DayWidget.keep(getContext(), call.getData());
        call.resolve();
    }

    @PluginMethod
    public void opened(PluginCall call) {
        JSObject r = new JSObject();
        String path = MainActivity.takePath();
        if (path != null) r.put("path", path);
        call.resolve(r);
    }
}
