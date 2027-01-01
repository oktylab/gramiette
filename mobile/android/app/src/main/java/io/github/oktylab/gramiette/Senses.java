package io.github.oktylab.gramiette;

import android.annotation.SuppressLint;
import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.location.OnNmeaMessageListener;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import androidx.annotation.NonNull;
import java.util.HashMap;
import java.util.Map;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
final class Senses {
    private final SensorManager sensors;
    private final LocationManager locations;
    private final Map<SensorEventListener, SensorEventListener> felt = new HashMap<>();
    private final Map<LocationListener, LocationListener> placed = new HashMap<>();
    private final Map<OnNmeaMessageListener, OnNmeaMessageListener> said = new HashMap<>();

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    Senses(Context context) {
        sensors = (SensorManager) context.getSystemService(Context.SENSOR_SERVICE);
        locations = (LocationManager) context.getSystemService(Context.LOCATION_SERVICE);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    Sensor of(int type) {
        Sensor sensor = sensors.getDefaultSensor(type);
        AppLog.note("sensor", sensor == null ? "type " + type : sensor.getStringType(), "now", sensor == null ? "not in this phone" : "there", "sensor", sensor == null ? null : sensor.getName());
        return sensor;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    void feel(Sensor sensor, int every, SensorEventListener listener, Handler handler) {
        if (sensor == null) return;
        SensorEventListener heard = felt.computeIfAbsent(listener, Felt::new);
        boolean isFelt = sensors.registerListener(heard, sensor, every, handler);
        if (!isFelt) AppLog.note("sensor", sensor.getStringType(), "now", "refused");
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    void feelNoMore(SensorEventListener listener) {
        SensorEventListener heard = felt.remove(listener);
        if (heard == null) return;
        sensors.unregisterListener(heard);
        AppLog.note("sensor", listener.getClass().getSimpleName(), "now", "off");
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @SuppressLint("MissingPermission")
    void place(String provider, long everyMs, LocationListener listener) {
        boolean isThere = locations.getAllProviders().contains(provider);
        AppLog.note("place", provider, "now", isThere ? "on" : "not in this phone", "isEnabled", isThere && locations.isProviderEnabled(provider));
        if (isThere) locations.requestLocationUpdates(provider, everyMs, 0, placed.computeIfAbsent(listener, Placed::new), Looper.getMainLooper());
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    void placeNoMore(LocationListener listener) {
        LocationListener heard = placed.remove(listener);
        if (heard == null) return;
        locations.removeUpdates(heard);
        AppLog.note("place", "all", "now", "off");
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @SuppressLint("MissingPermission")
    void hearSatellites(OnNmeaMessageListener listener, Handler handler) {
        if (!locations.getAllProviders().contains(LocationManager.GPS_PROVIDER)) return;
        OnNmeaMessageListener heard = (message, at) -> {
            AppLog.note("place", "satellites", "said", message);
            listener.onNmeaMessage(message, at);
        };
        said.put(listener, heard);
        locations.addNmeaListener(heard, handler);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    void hearSatellitesNoMore(OnNmeaMessageListener listener) {
        OnNmeaMessageListener heard = said.remove(listener);
        if (heard != null) locations.removeNmeaListener(heard);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static final class Felt implements SensorEventListener {
        private final SensorEventListener to;

        Felt(SensorEventListener to) {
            this.to = to;
        }

        @Override
        public void onSensorChanged(SensorEvent event) {
            AppLog.note("sensor", event.sensor.getStringType(), "values", event.values.clone(), "accuracy", event.accuracy);
            to.onSensorChanged(event);
        }

        @Override
        public void onAccuracyChanged(Sensor sensor, int accuracy) {
            AppLog.note("sensor", sensor.getStringType() + " accuracy", "accuracy", accuracy);
            to.onAccuracyChanged(sensor, accuracy);
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static final class Placed implements LocationListener {
        private final LocationListener to;

        Placed(LocationListener to) {
            this.to = to;
        }

        @Override
        public void onLocationChanged(@NonNull Location place) {
            long oldMs = SystemClock.elapsedRealtime() - place.getElapsedRealtimeNanos() / 1_000_000;
            AppLog.note("place", String.valueOf(place.getProvider()), "lat", place.getLatitude(), "lon", place.getLongitude(), "within", place.hasAccuracy() ? place.getAccuracy() : null, "height", place.hasAltitude() ? place.getAltitude() : null, "speed", place.hasSpeed() ? place.getSpeed() : null, "oldMs", oldMs);
            to.onLocationChanged(place);
        }

        @Override
        public void onProviderEnabled(@NonNull String provider) {
            AppLog.note("place", provider, "now", "enabled");
            to.onProviderEnabled(provider);
        }

        @Override
        public void onProviderDisabled(@NonNull String provider) {
            AppLog.note("place", provider, "now", "disabled");
            to.onProviderDisabled(provider);
        }

        @Override
        public void onStatusChanged(String provider, int status, Bundle extras) {}
    }
}
