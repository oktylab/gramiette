package io.github.oktylab.gramiette;

import java.util.ArrayList;
import java.util.List;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
final class RouteGuess {
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    static final class Place {
        final double t;
        final double east;
        final double north;
        final double accuracy;
        final double speed;
        final boolean isFresh;
        final boolean isKnown;

        Place(double t, double east, double north, double accuracy, double speed, boolean isFresh, boolean isKnown) {
            this.t = t;
            this.east = east;
            this.north = north;
            this.accuracy = accuracy;
            this.speed = speed;
            this.isFresh = isFresh;
            this.isKnown = isKnown;
        }
    }

    private final RouteRules rules;
    private final List<Place> places;
    private final double[] offs;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private RouteGuess(RouteRules rules, List<Place> all) {
        this.rules = rules;
        places = spaced(all);
        double fresh = freshSpread();
        offs = new double[places.size()];
        for (int i = 0; i < offs.length; i++) {
            Place place = places.get(i);
            offs[i] = place.isKnown ? 0 : Math.max(place.accuracy * rules.drift, place.isFresh ? fresh : 0);
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    static double metres(RouteRules rules, List<Place> places) {
        return places.size() < 2 ? 0 : new RouteGuess(rules, places).along();
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private double along() {
        boolean[] isStanding = standing();
        double[] east = axis(true, isStanding);
        double[] north = axis(false, isStanding);
        together(east, north, isStanding);
        double metres = 0;
        int last = 0;
        for (int i = 1; i < east.length; i++) {
            double gone = Math.hypot(east[i] - east[last], north[i] - north[last]);
            boolean isEnd = i == east.length - 1;
            double next = isEnd ? 0 : Math.hypot(east[i + 1] - east[last], north[i + 1] - north[last]);
            if (!isEnd && Math.max(gone, next) < rules.leastStep) continue;
            metres += gone;
            last = i;
        }
        return metres;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private List<Place> spaced(List<Place> all) {
        List<Place> kept = new ArrayList<>();
        for (int i = 0; i < all.size(); i++) {
            Place place = all.get(i);
            boolean isNext = kept.isEmpty() || place.t - kept.get(kept.size() - 1).t >= rules.every;
            if (isNext || place.isKnown || i == all.size() - 1) kept.add(place);
        }
        return kept;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private double freshSpread() {
        List<Place> spots = new ArrayList<>();
        Place before = null;
        for (Place place : places) {
            if (!place.isFresh) continue;
            if (before == null || Math.hypot(place.east - before.east, place.north - before.north) > rules.sameSpot) spots.add(place);
            before = place;
        }
        List<Double> off = new ArrayList<>();
        for (int i = 1; i < spots.size() - 1; i++) {
            Place from = spots.get(i - 1);
            Place here = spots.get(i);
            Place to = spots.get(i + 1);
            double share = (here.t - from.t) / (to.t - from.t);
            double east = from.east + share * (to.east - from.east);
            double north = from.north + share * (to.north - from.north);
            off.add(Math.hypot(here.east - east, here.north - north));
        }
        if (off.isEmpty()) return 0;
        off.sort(null);
        int half = off.size() / 2;
        double middle = off.size() % 2 == 1 ? off.get(half) : (off.get(half - 1) + off.get(half)) / 2;
        return middle * rules.middleToSpread;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private boolean[] standing() {
        int count = places.size();
        boolean[] stopped = new boolean[count];
        boolean[] wentOn = new boolean[count];
        double moves = 0;
        double stands = 0;
        for (int i = 0; i < count; i++) {
            double says = forStanding(i);
            stopped[i] = moves + rules.change < stands;
            wentOn[i] = stands + rules.change < moves;
            double moved = moves;
            double stood = stands;
            moves = (wentOn[i] ? stood + rules.change : moved) + Math.max(0, says);
            stands = (stopped[i] ? moved + rules.change : stood) + Math.max(0, -says);
        }
        boolean isStanding = stands < moves;
        boolean[] all = new boolean[count];
        for (int i = count - 1; i >= 0; i--) {
            all[i] = isStanding;
            if (isStanding ? stopped[i] : wentOn[i]) isStanding = !isStanding;
        }
        return all;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private double forStanding(int i) {
        Place here = places.get(i);
        if (here.isKnown) return 0;
        double off = offs[i];
        double wide = Math.pow((4 * off * Math.sqrt(2 * rules.driftFor)) / rules.walks, 2.0 / 3);
        double over = Math.max(rules.overLeast, Math.min(rules.overMost, wide));
        double[] before = middle(i, -1, over);
        double[] after = middle(i, 1, over);
        double seconds = after[0] - before[0];
        double since = i == 0 ? 1 : here.t - places.get(i - 1).t;
        double says = 0;
        if (seconds > rules.every) {
            double speed = Math.hypot(after[1] - before[1], after[2] - before[2]) / seconds;
            double still = (off * Math.sqrt(share(before[3]) + share(after[3]))) / seconds;
            says = likelier(speed, still, 2) * Math.min(1, since / (rules.driftFor / 4));
        }
        if (Double.isNaN(here.speed)) return says;
        double felt = Math.max(-1, Math.min(1, likelier(here.speed, rules.felt, 1)));
        return says + felt * Math.min(rules.every, since);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private double share(double over) {
        return Math.min(1, rules.driftFor / Math.max(1, over));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private double likelier(double speed, double spread, double sides) {
        double walking = Math.hypot(spread, rules.walksSpread);
        double still = speed / spread;
        double walks = (Math.min(speed, rules.walks) - rules.walks) / walking;
        double says = (walks * walks - still * still) / 2 + sides * Math.log(walking / spread);
        return Math.max(-rules.sure, Math.min(rules.sure, says));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private double[] middle(int from, int way, double over) {
        double start = places.get(from).t;
        double[] sum = new double[4];
        int count = 0;
        for (int i = from; i >= 0 && i < places.size(); i += way) {
            Place place = places.get(i);
            if (Math.abs(place.t - start) > over) break;
            sum[0] += place.t;
            sum[1] += place.east;
            sum[2] += place.north;
            sum[3] = Math.abs(place.t - start);
            count++;
        }
        return new double[] { sum[0] / count, sum[1] / count, sum[2] / count, sum[3] };
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private double[] axis(boolean isEast, boolean[] isStanding) {
        List<RouteBelief> expected = new ArrayList<>();
        List<RouteBelief> known = new ArrayList<>();
        for (int i = 0; i < offs.length; i++) {
            Place place = places.get(i);
            double fresh = place.isFresh ? rules.anew : 0;
            double anew = Math.max(rules.shake, offs[i] * Math.sqrt(fresh));
            double lasting = offs[i] * Math.sqrt(1 - fresh);
            double at = isEast ? place.east : place.north;
            RouteBelief now = i == 0
                ? RouteBelief.begun(at, lasting + anew, rules.startsAt, lasting)
                : known.get(i - 1).later(place.t - places.get(i - 1).t, rules, lasting);
            expected.add(now);
            RouteBelief seen = now.told(new double[] { 1, 0, place.isKnown ? 0 : 1 }, at, anew, rules.odd);
            known.add(isStanding[i] ? seen.told(new double[] { 0, 1, 0 }, 0, rules.stands, rules.odd) : seen);
        }
        double[] line = new double[offs.length];
        double[] later = known.get(offs.length - 1).state;
        for (int i = offs.length - 1; i >= 0; i--) {
            if (i < offs.length - 1) later = known.get(i).lookedBack(expected.get(i + 1), later);
            line[i] = later[0];
        }
        return line;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void together(double[] east, double[] north, boolean[] isStanding) {
        for (int from = 0; from < east.length; from++) {
            if (!isStanding[from]) continue;
            int to = from;
            while (to + 1 < east.length && isStanding[to + 1]) to++;
            double[] sum = new double[2];
            Place known = null;
            for (int i = from; i <= to; i++) {
                sum[0] += east[i] / (to - from + 1);
                sum[1] += north[i] / (to - from + 1);
                if (known == null && places.get(i).isKnown) known = places.get(i);
            }
            for (int i = from; i <= to; i++) {
                east[i] = known == null ? sum[0] : known.east;
                north[i] = known == null ? sum[1] : known.north;
            }
            from = to;
        }
    }
}
