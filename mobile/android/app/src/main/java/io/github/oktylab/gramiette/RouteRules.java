package io.github.oktylab.gramiette;

import com.getcapacitor.JSObject;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
final class RouteRules {
    final double worstAccuracy;
    final double settles;
    final double settledWithin;
    final double settled;
    final double believedAfter;
    final double fastestKmh;

    final double turn;
    final double turnPerSpeed;
    final double shake;
    final double drift;
    final double driftLeast;
    final double driftMost;
    final double driftFor;
    final double odd;
    final double lostAfter;
    final double lostSpeed;
    final double startsWithin;
    final double startsAt;
    final double stands;

    final double feltSpread;
    final double feltMost;
    final double placesSpread;
    final double placesSpreadAlone;
    final double placesMost;
    final double over;
    final double walks;
    final double walksSpread;
    final double change;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    interface Numbers {
        double get(String name);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    RouteRules(JSObject from) {
        this((name) -> from.optDouble(name, 0));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    RouteRules(Numbers from) {
        worstAccuracy = from.get("worstAccuracy");
        settles = from.get("settles");
        settledWithin = from.get("settledWithin");
        settled = from.get("settled");
        believedAfter = from.get("believedAfter");
        fastestKmh = from.get("fastestKmh");
        turn = from.get("turn");
        turnPerSpeed = from.get("turnPerSpeed");
        shake = from.get("shake");
        drift = from.get("drift");
        driftLeast = from.get("driftLeast");
        driftMost = from.get("driftMost");
        driftFor = from.get("driftFor");
        odd = from.get("odd");
        lostAfter = from.get("lostAfter");
        lostSpeed = from.get("lostSpeed");
        startsWithin = from.get("startsWithin");
        startsAt = from.get("startsAt");
        stands = from.get("stands");
        feltSpread = from.get("feltSpread");
        feltMost = from.get("feltMost");
        placesSpread = from.get("placesSpread");
        placesSpreadAlone = from.get("placesSpreadAlone");
        placesMost = from.get("placesMost");
        over = from.get("over");
        walks = from.get("walks");
        walksSpread = from.get("walksSpread");
        change = from.get("change");
    }
}
