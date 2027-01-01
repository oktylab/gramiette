package io.github.oktylab.gramiette;

import java.util.ArrayList;
import java.util.List;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
final class RouteMeter {
    private static final double DEGREE_M = Math.toRadians(6_371_009);

    private final RouteRules rules;
    private final List<RouteOrder.Place> doubted = new ArrayList<>();
    private RouteOrder.Place start;
    private RouteOrder.Place last;
    private RouteAxis east;
    private RouteAxis north;
    private RouteStanding standing;
    private final List<RouteOrder.Place> rough = new ArrayList<>();
    private double metres;
    private double guessed = -1;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    RouteMeter(RouteRules rules) {
        this.rules = rules;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    double metres() {
        if (guessed < 0) guessed = isOpenLong() ? guess(rough, last, null) : 0;
        return metres + guessed;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    void add(RouteOrder.Place fix, boolean isAfterBreak) {
        guessed = -1;
        if (isAfterBreak) {
            close(null);
            begin();
        }
        if (fix.isOfNetworks || fix.accuracy > rules.worstAccuracy) rough.add(fix);
        if (!fix.isOfNetworks) take(fix);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void take(RouteOrder.Place fix) {
        if (fix.accuracy > rules.worstAccuracy) return;
        if (last == null || isReachable(last, fix)) {
            doubted.clear();
            walk(fix);
            return;
        }
        doubted.add(fix);
        if (doubted.size() > rules.believedAfter) doubted.remove(0);
        if (doubted.size() < rules.believedAfter || !isReachable(doubted.get(0), fix)) return;
        List<RouteOrder.Place> believed = new ArrayList<>(doubted);
        begin();
        for (RouteOrder.Place one : believed) walk(one);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void begin() {
        doubted.clear();
        last = null;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void walk(RouteOrder.Place fix) {
        if (start == null) start = fix;
        boolean isGuessed = close(fix);
        double toEast = eastOf(fix);
        double toNorth = northOf(fix);
        double drift = Math.max(rules.driftLeast, Math.min(rules.driftMost, fix.accuracy * rules.drift));
        double seconds = last == null ? 0 : fix.t - last.t;
        double[] before = null;
        if (last == null) {
            east = new RouteAxis(rules, toEast);
            north = new RouteAxis(rules, toNorth);
            standing = new RouteStanding(rules);
        } else {
            before = new double[] { east.place(), north.place() };
            double speed = Math.hypot(east.pace(), north.pace());
            east.goOn(seconds, speed);
            north.goOn(seconds, speed);
        }
        last = fix;
        boolean isStanding = standing.sees(fix.t, toEast, toNorth, fix.speed);
        east.see(toEast, drift, isStanding);
        north.see(toNorth, drift, isStanding);
        if (!isStanding && !Double.isNaN(fix.speed)) feel(fix);
        if (before == null || isStanding || isGuessed) return;
        boolean isLost = seconds > rules.lostAfter;
        metres += isLost
            ? Math.hypot(east.place() - before[0], north.place() - before[1])
            : Math.hypot(east.pace(), north.pace()) * seconds;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void feel(RouteOrder.Place fix) {
        double going = Math.hypot(east.pace(), north.pace());
        boolean isPointed = !Double.isNaN(fix.bearing) && fix.speed > rules.turnsFrom;
        if (!isPointed && going <= rules.turnsFrom) return;
        double toEast = isPointed ? Math.sin(Math.toRadians(fix.bearing)) : east.pace() / going;
        double toNorth = isPointed ? Math.cos(Math.toRadians(fix.bearing)) : north.pace() / going;
        double off = Math.toRadians(Double.isNaN(fix.bearingOff) ? rules.bearingUsual : fix.bearingOff);
        double turned = fix.speed * Math.max(rules.bearingLeast, Math.min(rules.bearingMost, off));
        double beside = Math.hypot(turned, rules.pace);
        east.feel(fix.speed * toEast, isPointed ? Math.hypot(rules.pace * toEast, beside * toNorth) : rules.pace / Math.max(0.01, Math.abs(toEast)));
        north.feel(fix.speed * toNorth, isPointed ? Math.hypot(rules.pace * toNorth, beside * toEast) : rules.pace / Math.max(0.01, Math.abs(toNorth)));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private boolean close(RouteOrder.Place known) {
        List<RouteOrder.Place> before = new ArrayList<>();
        for (RouteOrder.Place fix : rough) if (known == null || fix.t < known.t) before.add(fix);
        rough.removeAll(before);
        if (before.isEmpty() || !isLong(before, known)) return false;
        metres += guess(before, last, known);
        return true;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    boolean isOpenLong() {
        return !rough.isEmpty() && isLong(rough, null);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private boolean isLong(List<RouteOrder.Place> over, RouteOrder.Place known) {
        double from = (last == null ? over.get(0) : last).t;
        double to = (known == null ? over.get(over.size() - 1) : known).t;
        return last != null && known != null ? to - from > rules.lostAfter : to - from >= rules.heardWithin;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private double guess(List<RouteOrder.Place> over, RouteOrder.Place from, RouteOrder.Place to) {
        if (start == null) start = over.get(0);
        List<RouteGuess.Place> places = new ArrayList<>();
        if (from != null) places.add(new RouteGuess.Place(from.t, east.place(), north.place(), 0, Double.NaN, false, true));
        for (RouteOrder.Place fix : over) places.add(placeOf(fix, false));
        if (to != null) places.add(placeOf(to, true));
        return RouteGuess.metres(rules, places);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private RouteGuess.Place placeOf(RouteOrder.Place fix, boolean isKnown) {
        return new RouteGuess.Place(
            fix.t,
            eastOf(fix),
            northOf(fix),
            fix.accuracy,
            isKnown ? Double.NaN : fix.speed,
            fix.isOfNetworks,
            isKnown
        );
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private double eastOf(RouteOrder.Place fix) {
        return (fix.lon - start.lon) * DEGREE_M * Math.cos(Math.toRadians(start.lat));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private double northOf(RouteOrder.Place fix) {
        return (fix.lat - start.lat) * DEGREE_M;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private boolean isReachable(RouteOrder.Place from, RouteOrder.Place to) {
        double toEast = (to.lon - from.lon) * DEGREE_M * Math.cos(Math.toRadians(from.lat));
        double toNorth = (to.lat - from.lat) * DEGREE_M;
        return Math.hypot(toEast, toNorth) <= (rules.fastestKmh / 3.6) * Math.max(1, to.t - from.t);
    }
}
