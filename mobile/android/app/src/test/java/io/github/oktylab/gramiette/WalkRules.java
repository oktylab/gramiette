package io.github.oktylab.gramiette;

import java.util.HashMap;
import java.util.Map;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
final class WalkRules {
    private static final Map<String, Double> NUMBERS = new HashMap<>();

    static {
        NUMBERS.put("worstAccuracy", 30.0);
        NUMBERS.put("settles", 20.0);
        NUMBERS.put("settledWithin", 1.5);
        NUMBERS.put("settled", 8.0);
        NUMBERS.put("believedAfter", 5.0);
        NUMBERS.put("fastestKmh", 110.0);
        NUMBERS.put("turn", 0.17);
        NUMBERS.put("turnPerSpeed", 0.05);
        NUMBERS.put("shake", 2.5);
        NUMBERS.put("drift", 0.6);
        NUMBERS.put("driftLeast", 1.2);
        NUMBERS.put("driftMost", 9.0);
        NUMBERS.put("driftFor", 60.0);
        NUMBERS.put("odd", 3.0);
        NUMBERS.put("lostAfter", 10.0);
        NUMBERS.put("lostSpeed", 1.5);
        NUMBERS.put("startsWithin", 20.0);
        NUMBERS.put("startsAt", 3.0);
        NUMBERS.put("stands", 0.1);
        NUMBERS.put("feltSpread", 0.25);
        NUMBERS.put("feltMost", 2.0);
        NUMBERS.put("placesSpread", 0.15);
        NUMBERS.put("placesSpreadAlone", 0.35);
        NUMBERS.put("placesMost", 4.0);
        NUMBERS.put("over", 10.0);
        NUMBERS.put("walks", 1.1);
        NUMBERS.put("walksSpread", 0.6);
        NUMBERS.put("change", 6.0);
    }

    static final RouteRules RULES = new RouteRules(NUMBERS::get);

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private WalkRules() {}
}
