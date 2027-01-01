package io.github.oktylab.gramiette;

import android.hardware.GeomagneticField;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.location.Location;
import android.os.Build;
import android.os.Bundle;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
final class RecordingLine {
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private RecordingLine() {}

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    static String of(String source, JSONObject reading) throws JSONException {
        return new JSONObject().put(source, reading).toString();
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    static JSONObject of(Location at) throws JSONException {
        JSONObject out = new JSONObject()
            .put("provider", at.getProvider())
            .put("time", at.getTime())
            .put("elapsedRealtimeNanos", at.getElapsedRealtimeNanos())
            .put("latitude", at.getLatitude())
            .put("longitude", at.getLongitude());
        if (at.hasAccuracy()) out.put("accuracy", number(at.getAccuracy()));
        if (at.hasAltitude()) out.put("altitude", number(at.getAltitude()));
        if (at.hasSpeed()) out.put("speed", number(at.getSpeed()));
        if (at.hasBearing()) out.put("bearing", number(at.getBearing()));
        if (Build.VERSION.SDK_INT >= 26) {
            if (at.hasVerticalAccuracy()) out.put("verticalAccuracyMeters", number(at.getVerticalAccuracyMeters()));
            if (at.hasSpeedAccuracy()) out.put("speedAccuracyMetersPerSecond", number(at.getSpeedAccuracyMetersPerSecond()));
            if (at.hasBearingAccuracy()) out.put("bearingAccuracyDegrees", number(at.getBearingAccuracyDegrees()));
        }
        if (Build.VERSION.SDK_INT >= 29 && at.hasElapsedRealtimeUncertaintyNanos()) out.put("elapsedRealtimeUncertaintyNanos", number(at.getElapsedRealtimeUncertaintyNanos()));
        if (Build.VERSION.SDK_INT >= 34) {
            if (at.hasMslAltitude()) out.put("mslAltitudeMeters", number(at.getMslAltitudeMeters()));
            if (at.hasMslAltitudeAccuracy()) out.put("mslAltitudeAccuracyMeters", number(at.getMslAltitudeAccuracyMeters()));
        }
        if (Build.VERSION.SDK_INT >= 31) out.put("isMock", at.isMock());
        else out.put("isFromMockProvider", at.isFromMockProvider());
        if (at.getExtras() != null) out.put("extras", of(at.getExtras()));
        return out;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    static JSONObject of(SensorEvent event) throws JSONException {
        JSONArray values = new JSONArray();
        for (float value : event.values) values.put(number(value));
        JSONObject out = new JSONObject().put("values", values).put("accuracy", event.accuracy).put("timestamp", event.timestamp);
        if (Build.VERSION.SDK_INT >= 33) out.put("firstEventAfterDiscontinuity", event.firstEventAfterDiscontinuity);
        return out;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    static JSONObject of(Sensor sensor) throws JSONException {
        JSONObject out = new JSONObject()
            .put("name", sensor.getName())
            .put("vendor", sensor.getVendor())
            .put("version", sensor.getVersion())
            .put("type", sensor.getType())
            .put("stringType", sensor.getStringType())
            .put("id", sensor.getId())
            .put("maximumRange", number(sensor.getMaximumRange()))
            .put("resolution", number(sensor.getResolution()))
            .put("power", number(sensor.getPower()))
            .put("minDelay", sensor.getMinDelay())
            .put("maxDelay", sensor.getMaxDelay())
            .put("reportingMode", sensor.getReportingMode())
            .put("fifoMaxEventCount", sensor.getFifoMaxEventCount())
            .put("fifoReservedEventCount", sensor.getFifoReservedEventCount())
            .put("isWakeUpSensor", sensor.isWakeUpSensor())
            .put("isDynamicSensor", sensor.isDynamicSensor())
            .put("isAdditionalInfoSupported", sensor.isAdditionalInfoSupported());
        if (Build.VERSION.SDK_INT >= 26) out.put("highestDirectReportRateLevel", sensor.getHighestDirectReportRateLevel());
        return out;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    static JSONObject fieldAt(Location place) throws JSONException {
        GeomagneticField field = new GeomagneticField((float) place.getLatitude(), (float) place.getLongitude(), (float) place.getAltitude(), place.getTime());
        return new JSONObject()
            .put("declination", number(field.getDeclination()))
            .put("inclination", number(field.getInclination()))
            .put("fieldStrength", number(field.getFieldStrength()));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    static JSONObject clock(String is, long now, long measured, int boot) throws JSONException {
        return new JSONObject().put("is", is).put("currentTimeMillis", now).put("elapsedRealtimeNanos", measured).put("boot_count", boot);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static JSONObject of(Bundle extras) throws JSONException {
        JSONObject out = new JSONObject();
        for (String key : extras.keySet()) {
            Object wrapped = JSONObject.wrap(extras.get(key));
            out.put(key, wrapped == null ? String.valueOf(extras.get(key)) : wrapped);
        }
        return out;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static Object number(Number value) {
        return Double.isNaN(value.doubleValue()) || Double.isInfinite(value.doubleValue()) ? JSONObject.NULL : value;
    }
}
