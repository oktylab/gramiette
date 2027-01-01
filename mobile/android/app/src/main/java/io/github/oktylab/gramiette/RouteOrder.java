package io.github.oktylab.gramiette;

import java.util.ArrayList;
import java.util.List;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
final class RouteOrder {
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    static final class Place {
        final double t;
        final double lat;
        final double lon;
        final double accuracy;
        final double speed;
        final double bearing;
        final double bearingOff;
        final boolean isOfNetworks;
        private boolean isAfterBreak;

        Place(double t, double lat, double lon, double accuracy, double speed, boolean isOfNetworks) {
            this(t, lat, lon, accuracy, new double[] { speed, Double.NaN, Double.NaN }, isOfNetworks);
        }

        Place(double t, double lat, double lon, double accuracy, double[] going, boolean isOfNetworks) {
            this.t = t;
            this.lat = lat;
            this.lon = lon;
            this.accuracy = accuracy;
            speed = going[0];
            bearing = going[1];
            bearingOff = going[2];
            this.isOfNetworks = isOfNetworks;
        }
    }

    private final RouteRules rules;
    private final List<Place> places = new ArrayList<>();
    private final RouteSteady steady;
    private RouteMeter meter;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    RouteOrder(RouteRules rules) {
        this.rules = rules;
        meter = new RouteMeter(rules);
        steady = new RouteSteady(rules);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    double metres() {
        return places.isEmpty() ? 0 : steady.of(meter.metres(), places.get(places.size() - 1).t, meter.isOpenLong());
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    void add(Place place, boolean isAfterBreak) {
        int later = places.size();
        while (later > 0 && places.get(later - 1).t > place.t) later--;
        boolean isLate = later < places.size();
        if (isLate && isAfterBreak) places.get(later).isAfterBreak = false;
        place.isAfterBreak = isAfterBreak;
        places.add(later, place);
        if (isBeside(later)) return;
        if (isLate) countAgain();
        else meter.add(place, isAfterBreak);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void countAgain() {
        meter = new RouteMeter(rules);
        for (int i = 0; i < places.size(); i++) if (!isBeside(i)) meter.add(places.get(i), places.get(i).isAfterBreak);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private boolean isBeside(int number) {
        Place place = places.get(number);
        if (!place.isOfNetworks) return false;
        for (int i = number; i > 0 && !places.get(i).isAfterBreak; i--) {
            Place before = places.get(i - 1);
            if (place.t - before.t > rules.lostAfter) return false;
            if (!before.isOfNetworks) return true;
        }
        return false;
    }
}
