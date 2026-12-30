package io.github.oktylab.portion;

import android.annotation.SuppressLint;
import android.content.Context;
import android.hardware.SensorManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Bundle;
import android.os.Looper;
import android.os.SystemClock;
import androidx.annotation.NonNull;

final class Whereabouts implements LocationListener {
    interface Taker extends Compass.Taker {
        void off(boolean isOff);

        void place(Location place, boolean isOld);
    }

    private static final long EVERY_MS = 1000;
    private static final long SATELLITES_MS = 10_000;
    private static final long OLD_MS = 15_000;

    private final Context context;
    private final LocationManager locations;
    private final Compass compass;
    private final Taker taker;
    private long satellitesAt;

    Whereabouts(Context context, Taker taker) {
        this.context = context;
        this.taker = taker;
        locations = (LocationManager) context.getSystemService(Context.LOCATION_SERVICE);
        compass = new Compass(context, taker);
    }

    @SuppressLint("MissingPermission")
    void start() {
        boolean isOn = RoutePlaces.isOn(context);
        taker.off(!isOn);
        Location last = isOn ? RoutePlaces.last(context) : null;
        if (last != null) take(last);
        for (String provider : new String[] { LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER }) {
            if (locations.getAllProviders().contains(provider)) {
                locations.requestLocationUpdates(provider, EVERY_MS, 0, this, Looper.getMainLooper());
            }
        }
        compass.start(SensorManager.SENSOR_DELAY_UI);
    }

    void stop() {
        locations.removeUpdates(this);
        compass.stop();
    }

    @Override
    public void onLocationChanged(@NonNull Location place) {
        long now = SystemClock.elapsedRealtime();
        if (LocationManager.GPS_PROVIDER.equals(place.getProvider())) satellitesAt = now;
        else if (satellitesAt != 0 && now - satellitesAt < SATELLITES_MS) return;
        take(place);
    }

    private void take(Location place) {
        long age = SystemClock.elapsedRealtime() - place.getElapsedRealtimeNanos() / 1_000_000;
        compass.isAt(place);
        taker.place(place, age > OLD_MS);
    }

    @Override
    public void onProviderEnabled(@NonNull String provider) {
        taker.off(!RoutePlaces.isOn(context));
    }

    @Override
    public void onProviderDisabled(@NonNull String provider) {
        taker.off(!RoutePlaces.isOn(context));
    }

    @Override
    public void onStatusChanged(String provider, int status, Bundle extras) {}
}
