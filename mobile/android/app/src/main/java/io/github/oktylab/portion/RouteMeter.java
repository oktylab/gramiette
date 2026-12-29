package io.github.oktylab.portion;

import java.util.ArrayList;
import java.util.List;

/**
 * How far somebody has gone, for the notice and the voice while the page sleeps. It reads the places by the
 * same rules as the page (src/rules/activity/trackOf.ts) and with the numbers the page hands over, a few
 * places behind, because each is evened out with the ones after it.
 */
final class RouteMeter {

    /** The numbers of src/config/activity.ts. */
    static final class Rules {

        double worstAccuracy;
        double evenOver;
        double leastStep;
        double stepPerDoubt;
        double stillBelow;
        double stillReach;
        double settles;
        double settledWithin;
        int believedAfter;
        double fastestKmh;
    }

    private static final class Fix {

        final double t;
        final double lat;
        final double lon;
        /** metres it may be off */
        final double accuracy;
        /** m/s; not a number where the phone does not say */
        final double speed;

        Fix(double t, double lat, double lon, double accuracy, double speed) {
            this.t = t;
            this.lat = lat;
            this.lon = lon;
            this.accuracy = accuracy;
            this.speed = speed;
        }
    }

    private static final double EARTH_M = 6_371_009;
    private static final int AROUND = 10;
    /** What a place is evened out with lies within 3 times 6 seconds. */
    private static final double REACH_S = 18;

    private final Rules rules;
    private final List<Fix> piece = new ArrayList<>();
    private final List<Fix> doubted = new ArrayList<>();
    /** the first ones after a start or a break, until it is known how good they get; null after that */
    private List<Fix> early = new ArrayList<>();
    private int next;
    private Fix step;
    private double metres;

    RouteMeter(Rules rules) {
        this.rules = rules;
    }

    /** With the last stretch as a straight line, which is not evened out yet. */
    double metres() {
        if (step == null || piece.isEmpty()) return metres;
        double rest = between(step, piece.get(piece.size() - 1));
        return rest < leastStep(step, piece.get(piece.size() - 1)) ? metres : metres + rest;
    }

    void add(double t, double lat, double lon, double accuracy, double speed, boolean isAfterBreak) {
        Fix fix = new Fix(t, lat, lon, accuracy, speed);
        if (isAfterBreak) {
            settle();
            begin();
            early = new ArrayList<>();
        }
        if (early != null && (early.isEmpty() || t - early.get(0).t <= rules.settles)) {
            early.add(fix);
            return;
        }
        settle();
        take(fix);
    }

    /** At a start the places get better from one to the next: those before the first good one are left out. */
    private void settle() {
        if (early == null) return;
        List<Fix> first = early;
        early = null;
        double best = Double.MAX_VALUE;
        for (Fix fix : first) best = Math.min(best, fix.accuracy);
        double good = Math.max(rules.leastStep, best * rules.settledWithin);
        boolean isGood = false;
        for (Fix fix : first) {
            isGood = isGood || fix.accuracy <= good;
            if (isGood) take(fix);
        }
    }

    private void take(Fix fix) {
        if (fix.accuracy > rules.worstAccuracy) return;
        if (piece.isEmpty() || isReachable(piece.get(piece.size() - 1), fix)) {
            piece.add(fix);
            doubted.clear();
        } else {
            doubted.add(fix);
            if (doubted.size() < rules.believedAfter) return;
            // the places before these were the wrong ones
            List<Fix> believed = new ArrayList<>(doubted);
            begin();
            piece.addAll(believed);
        }
        while (next < piece.size() && isSettled(next)) walk(evened(next++));
        forget();
    }

    /** What was gone until here counts, and nothing between here and the next place. */
    private void begin() {
        while (next < piece.size()) walk(evened(next++));
        piece.clear();
        doubted.clear();
        next = 0;
        step = null;
    }

    private boolean isReachable(Fix last, Fix fix) {
        return between(last, fix) <= (rules.fastestKmh / 3.6) * Math.max(1, fix.t - last.t);
    }

    private boolean isSettled(int i) {
        Fix newest = piece.get(piece.size() - 1);
        return piece.size() - 1 - i >= AROUND && newest.t - piece.get(i).t > REACH_S;
    }

    private void walk(Fix fix) {
        if (step != null) {
            double gone = between(step, fix);
            if (gone < leastStep(step, fix)) return;
            metres += gone;
        }
        step = fix;
    }

    /** Only what cannot be wandering is a step. */
    private double leastStep(Fix from, Fix to) {
        double doubt = Math.max(from.accuracy, to.accuracy);
        return Math.max(rules.leastStep, doubt * (to.speed < rules.stillBelow ? rules.stillReach : rules.stepPerDoubt));
    }

    private Fix evened(int i) {
        Fix before = piece.get(Math.max(0, i - AROUND));
        Fix later = piece.get(Math.min(piece.size() - 1, i + AROUND));
        double speed = between(before, later) / Math.max(1, later.t - before.t);
        double seconds = Math.min(6, rules.evenOver / Math.max(speed, 0.1));
        Fix middle = piece.get(i);
        double weights = 0;
        double lat = 0;
        double lon = 0;
        double felt = 0;
        for (int way = -1; way <= 1; way += 2) {
            for (int at = way < 0 ? i : i + 1; at >= 0 && at < piece.size(); at += way) {
                Fix fix = piece.get(at);
                double apart = fix.t - middle.t;
                if (Math.abs(apart) > 3 * seconds) break;
                double weight = Math.exp(-(apart * apart) / (2 * seconds * seconds));
                weights += weight;
                lat += weight * fix.lat;
                lon += weight * fix.lon;
                felt += weight * (Double.isNaN(fix.speed) ? 0 : fix.speed);
            }
        }
        double feels = Double.isNaN(middle.speed) ? middle.speed : felt / weights;
        return new Fix(middle.t, lat / weights, lon / weights, middle.accuracy, feels);
    }

    /** Places that no later one is evened out with any more. */
    private void forget() {
        while (next > AROUND && piece.get(next).t - piece.get(0).t > 2 * REACH_S) {
            piece.remove(0);
            next--;
        }
    }

    private static double between(Fix from, Fix to) {
        double north = Math.sin(Math.toRadians(to.lat - from.lat) / 2);
        double east = Math.sin(Math.toRadians(to.lon - from.lon) / 2);
        double share = north * north + Math.cos(Math.toRadians(from.lat)) * Math.cos(Math.toRadians(to.lat)) * east * east;
        return 2 * EARTH_M * Math.asin(Math.min(1, Math.sqrt(share)));
    }
}
