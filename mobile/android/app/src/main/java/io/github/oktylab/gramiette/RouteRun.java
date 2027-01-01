package io.github.oktylab.gramiette;

import com.getcapacitor.JSObject;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
final class RouteRun {
    final String id;
    final long startedAt;
    final double seconds;
    final String title;
    final String pause;
    final String resume;
    final String paused;
    final String unit;
    final double unitM;
    final String language;
    final RouteRules rules;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    RouteRun(JSObject from) {
        id = from.getString("id", "");
        startedAt = from.optLong("startedAt", System.currentTimeMillis());
        seconds = from.optDouble("seconds", 0);
        title = from.getString("title", "");
        pause = from.getString("pause", "");
        resume = from.getString("resume", "");
        paused = from.getString("paused", "");
        unit = from.getString("unit", "km");
        unitM = from.optDouble("unitM", 1000);
        language = from.getString("language", "en");
        rules = new RouteRules(from);
    }
}
