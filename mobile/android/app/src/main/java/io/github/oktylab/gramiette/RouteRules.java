package io.github.oktylab.gramiette;

import com.getcapacitor.JSObject;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
final class RouteRules {
    final double worstAccuracy;
    final double believedAfter;
    final double fastestKmh;
    final double heardWithin;
    final double leastStep;
    final double shownAfter;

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

    final double pace;
    final double turnsFrom;
    final double bearingUsual;
    final double bearingLeast;
    final double bearingMost;
    final double feltSpread;
    final double feltMost;
    final double placesSpread;
    final double placesSpreadAlone;
    final double placesMost;
    final double over;
    final double walks;
    final double walksSpread;
    final double change;

    final double every;
    final double sameSpot;
    final double middleToSpread;
    final double anew;
    final double sure;
    final double felt;
    final double overLeast;
    final double overMost;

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
        pace = from.get("pace");
        turnsFrom = from.get("turnsFrom");
        bearingUsual = from.get("bearingUsual");
        bearingLeast = from.get("bearingLeast");
        bearingMost = from.get("bearingMost");
        feltSpread = from.get("feltSpread");
        feltMost = from.get("feltMost");
        placesSpread = from.get("placesSpread");
        placesSpreadAlone = from.get("placesSpreadAlone");
        placesMost = from.get("placesMost");
        over = from.get("over");
        walks = from.get("walks");
        walksSpread = from.get("walksSpread");
        change = from.get("change");
        heardWithin = from.get("heardWithin");
        leastStep = from.get("leastStep");
        shownAfter = from.get("shownAfter");
        every = from.get("every");
        sameSpot = from.get("sameSpot");
        middleToSpread = from.get("middleToSpread");
        anew = from.get("anew");
        sure = from.get("sure");
        felt = from.get("felt");
        overLeast = from.get("overLeast");
        overMost = from.get("overMost");
    }
}
