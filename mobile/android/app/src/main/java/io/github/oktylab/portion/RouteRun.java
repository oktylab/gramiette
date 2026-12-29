package io.github.oktylab.portion;

import com.getcapacitor.JSObject;

/** What the page says when a route starts: the words are in the person's language, the distance in their unit. */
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
    /** "{n} kilometres in {min} minutes"; empty when nothing is said */
    final String say;
    final String sayFirst;
    /** seconds of a fast and of a slow part; 0 without intervals */
    final int fast;
    final int slow;
    final String sayFast;
    final String saySlow;
    final RouteMeter.Rules rules = new RouteMeter.Rules();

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
        say = from.getString("say", "");
        sayFirst = from.getString("sayFirst", "");
        fast = from.optInt("fast", 0);
        slow = from.optInt("slow", 0);
        sayFast = from.getString("sayFast", "");
        saySlow = from.getString("saySlow", "");
        rules.worstAccuracy = from.optDouble("worstAccuracy", 30);
        rules.evenOver = from.optDouble("evenOver", 3);
        rules.leastStep = from.optDouble("leastStep", 8);
        rules.stepPerDoubt = from.optDouble("stepPerDoubt", 0.8);
        rules.stillBelow = from.optDouble("stillBelow", 0.4);
        rules.stillReach = from.optDouble("stillReach", 2);
        rules.settles = from.optDouble("settles", 20);
        rules.settledWithin = from.optDouble("settledWithin", 1.5);
        rules.believedAfter = from.optInt("believedAfter", 5);
        rules.fastestKmh = from.optDouble("fastestKmh", 110);
    }

    boolean hasIntervals() {
        return fast > 0 && slow > 0;
    }
}
