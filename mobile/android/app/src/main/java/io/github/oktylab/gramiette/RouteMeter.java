package io.github.oktylab.gramiette;

import java.util.ArrayList;
import java.util.List;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
final class RouteMeter {
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static final class Fix {
        final double t;
        final double lat;
        final double lon;
        final double accuracy;
        final double speed;

        Fix(double t, double lat, double lon, double accuracy, double speed) {
            this.t = t;
            this.lat = lat;
            this.lon = lon;
            this.accuracy = accuracy;
            this.speed = speed;
        }
    }

    private static final double DEGREE_M = Math.toRadians(6_371_009);

    private final RouteRules rules;
    private final List<Fix> doubted = new ArrayList<>();
    private List<Fix> early = new ArrayList<>();
    private Fix start;
    private Fix last;
    private RouteAxis east;
    private RouteAxis north;
    private RouteStanding standing;
    private double metres;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    RouteMeter(RouteRules rules) {
        this.rules = rules;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    double metres() {
        return metres;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    void add(double t, double lat, double lon, double accuracy, double speed, boolean isAfterBreak) {
        Fix fix = new Fix(t, lat, lon, accuracy, speed);
        if (isAfterBreak) {
            settle();
            begin();
            early = new ArrayList<>();
        } else if (early == null && last != null && doubted.isEmpty() && t - last.t > rules.lostAfter) {
            early = new ArrayList<>();
        }
        if (early != null && (early.isEmpty() || t - early.get(0).t <= rules.settles)) {
            early.add(fix);
            return;
        }
        settle();
        take(fix);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void settle() {
        if (early == null) return;
        List<Fix> first = early;
        early = null;
        double best = Double.MAX_VALUE;
        for (Fix fix : first) best = Math.min(best, fix.accuracy);
        double good = Math.max(rules.settled, best * rules.settledWithin);
        boolean isGood = false;
        for (Fix fix : first) {
            isGood = isGood || fix.accuracy <= good;
            if (isGood) take(fix);
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void take(Fix fix) {
        if (fix.accuracy > rules.worstAccuracy) return;
        if (last == null || isReachable(last, fix)) {
            doubted.clear();
            walk(fix);
            return;
        }
        doubted.add(fix);
        if (doubted.size() > rules.believedAfter) doubted.remove(0);
        if (doubted.size() < rules.believedAfter || !isReachable(doubted.get(0), fix)) return;
        List<Fix> believed = new ArrayList<>(doubted);
        begin();
        for (Fix one : believed) walk(one);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void begin() {
        doubted.clear();
        last = null;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void walk(Fix fix) {
        if (start == null) start = fix;
        double toEast = (fix.lon - start.lon) * DEGREE_M * Math.cos(Math.toRadians(start.lat));
        double toNorth = (fix.lat - start.lat) * DEGREE_M;
        double drift = Math.max(rules.driftLeast, Math.min(rules.driftMost, fix.accuracy * rules.drift));
        double seconds = last == null ? 0 : fix.t - last.t;
        double[] before = null;
        if (last == null) {
            east = new RouteAxis(rules, toEast, drift);
            north = new RouteAxis(rules, toNorth, drift);
            standing = new RouteStanding(rules);
        } else {
            before = new double[] { east.place(), north.place() };
            double speed = Math.hypot(east.pace(), north.pace());
            east.goOn(seconds, drift, speed);
            north.goOn(seconds, drift, speed);
        }
        last = fix;
        boolean isStanding = standing.sees(fix.t, toEast, toNorth, fix.speed);
        east.see(toEast, isStanding);
        north.see(toNorth, isStanding);
        if (before == null || isStanding) return;
        boolean isLost = seconds > rules.lostAfter;
        metres += isLost
            ? Math.hypot(east.place() - before[0], north.place() - before[1])
            : Math.hypot(east.pace(), north.pace()) * seconds;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private boolean isReachable(Fix from, Fix to) {
        double toEast = (to.lon - from.lon) * DEGREE_M * Math.cos(Math.toRadians(from.lat));
        double toNorth = (to.lat - from.lat) * DEGREE_M;
        return Math.hypot(toEast, toNorth) <= (rules.fastestKmh / 3.6) * Math.max(1, to.t - from.t);
    }
}
