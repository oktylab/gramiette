package io.github.oktylab.portion;

import android.os.Build;
import android.view.HapticFeedbackConstants;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * What a finger feels, and what its Back does (src/page/native/haptics.ts, systemBack.ts).
 *
 * The ticks are the phone's own, tuned by its maker and silent when touch feedback is off in the phone's
 * settings; a vibration made by hand is neither.
 */
@CapacitorPlugin(name = "Touch")
public class TouchPlugin extends Plugin {

    /** feel({ kind }): done, failed, on, off, passed, unpassed, step or held */
    @PluginMethod
    public void feel(PluginCall call) {
        int constant = constantFor(call.getString("kind", "done"));
        getActivity().runOnUiThread(() -> getBridge().getWebView().performHapticFeedback(constant));
        call.resolve();
    }

    /** back({ inside }): whether Back still has something to do in the app, or belongs to the phone */
    @PluginMethod
    public void back(PluginCall call) {
        boolean inside = Boolean.TRUE.equals(call.getBoolean("inside", true));
        getActivity().runOnUiThread(() -> ((MainActivity) getActivity()).keepBack(inside));
        call.resolve();
    }

    private static int constantFor(String kind) {
        boolean eleven = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R;
        boolean fourteen = Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE;
        switch (kind) {
            case "held":
                return HapticFeedbackConstants.LONG_PRESS;
            case "failed":
                return eleven ? HapticFeedbackConstants.REJECT : HapticFeedbackConstants.LONG_PRESS;
            case "on":
                return fourteen ? HapticFeedbackConstants.TOGGLE_ON : HapticFeedbackConstants.CLOCK_TICK;
            case "off":
                return fourteen ? HapticFeedbackConstants.TOGGLE_OFF : HapticFeedbackConstants.CLOCK_TICK;
            case "passed":
                return fourteen ? HapticFeedbackConstants.GESTURE_THRESHOLD_ACTIVATE : HapticFeedbackConstants.CLOCK_TICK;
            case "unpassed":
                return fourteen ? HapticFeedbackConstants.GESTURE_THRESHOLD_DEACTIVATE : HapticFeedbackConstants.CLOCK_TICK;
            case "step":
                return fourteen ? HapticFeedbackConstants.SEGMENT_FREQUENT_TICK : HapticFeedbackConstants.CLOCK_TICK;
            default:
                return eleven ? HapticFeedbackConstants.CONFIRM : HapticFeedbackConstants.CONTEXT_CLICK;
        }
    }
}
