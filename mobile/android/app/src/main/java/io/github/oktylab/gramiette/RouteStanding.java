package io.github.oktylab.gramiette;

import java.util.ArrayDeque;
import java.util.Deque;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
final class RouteStanding {
    private static final int PLACES = 3;

    private final RouteRules rules;
    private final Deque<double[]> last = new ArrayDeque<>();
    private double moves;
    private double stands;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    RouteStanding(RouteRules rules) {
        this.rules = rules;
        stands = rules.change / 2;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    boolean sees(double t, double east, double north, double speed) {
        last.addLast(new double[] { t, east, north });
        while (t - last.peekFirst()[0] > rules.over + 1) last.removeFirst();
        double says = Double.isNaN(speed)
            ? likelier(gone(), rules.placesSpreadAlone, rules.placesMost)
            : likelier(gone(), rules.placesSpread, rules.placesMost) + likelier(speed, rules.feltSpread, rules.feltMost);
        double before = moves;
        moves = Math.min(moves, stands + rules.change) + Math.max(0, says);
        stands = Math.min(stands, before + rules.change) + Math.max(0, -says);
        double least = Math.min(moves, stands);
        moves -= least;
        stands -= least;
        return stands < moves;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private double likelier(double speed, double spread, double most) {
        double still = -0.5 * Math.pow(speed / spread, 2) - Math.log(spread);
        double walking = -0.5 * Math.pow((Math.min(speed, rules.walks) - rules.walks) / rules.walksSpread, 2) - Math.log(rules.walksSpread);
        return Math.max(-most, Math.min(most, still - walking));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private double gone() {
        if (last.size() < 2 * PLACES) return rules.walks;
        double[] from = new double[3];
        double[] to = new double[3];
        int i = 0;
        for (double[] place : last) {
            for (int k = 0; k < 3; k++) {
                if (i < PLACES) from[k] += place[k] / PLACES;
                if (i >= last.size() - PLACES) to[k] += place[k] / PLACES;
            }
            i++;
        }
        double seconds = to[0] - from[0];
        return seconds < rules.over / 2 ? rules.walks : Math.hypot(to[1] - from[1], to[2] - from[2]) / seconds;
    }
}
