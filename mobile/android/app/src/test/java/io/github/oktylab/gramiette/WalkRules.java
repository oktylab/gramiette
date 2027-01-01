package io.github.oktylab.gramiette;

import java.util.HashMap;
import java.util.Map;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
final class WalkRules {
    private static final Map<String, Double> NUMBERS = new HashMap<>();

    static {
        NUMBERS.put("worstAccuracy", 30.0);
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
        NUMBERS.put("pace", 0.5);
        NUMBERS.put("turnsFrom", 0.3);
        NUMBERS.put("bearingUsual", 30.0);
        NUMBERS.put("bearingLeast", 0.3);
        NUMBERS.put("bearingMost", 1.5);
        NUMBERS.put("feltSpread", 0.25);
        NUMBERS.put("feltMost", 2.0);
        NUMBERS.put("placesSpread", 0.15);
        NUMBERS.put("placesSpreadAlone", 0.35);
        NUMBERS.put("placesMost", 4.0);
        NUMBERS.put("over", 10.0);
        NUMBERS.put("walks", 1.1);
        NUMBERS.put("walksSpread", 0.6);
        NUMBERS.put("change", 6.0);
        NUMBERS.put("heardWithin", 5.0);
        NUMBERS.put("shownAfter", 10.0);
        NUMBERS.put("leastStep", 3.0);
        NUMBERS.put("every", 5.0);
        NUMBERS.put("sameSpot", 1.0);
        NUMBERS.put("middleToSpread", 0.7);
        NUMBERS.put("anew", 0.5);
        NUMBERS.put("sure", 3.0);
        NUMBERS.put("felt", 0.35);
        NUMBERS.put("overLeast", 20.0);
        NUMBERS.put("overMost", 240.0);
    }

    static final RouteRules RULES = new RouteRules(NUMBERS::get);

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private WalkRules() {}
}
