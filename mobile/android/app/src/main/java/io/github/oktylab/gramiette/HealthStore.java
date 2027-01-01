package io.github.oktylab.gramiette;

import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.annotation.RequiresApi;
import androidx.health.connect.client.HealthConnectClient;
import androidx.health.connect.client.records.BodyFatRecord;
import androidx.health.connect.client.records.HydrationRecord;
import androidx.health.connect.client.records.NutritionRecord;
import androidx.health.connect.client.records.Record;
import androidx.health.connect.client.records.WeightRecord;
import androidx.health.connect.client.records.metadata.Metadata;
import androidx.health.connect.client.request.ReadRecordsRequest;
import androidx.health.connect.client.response.ReadRecordsResponse;
import androidx.health.connect.client.time.TimeRangeFilter;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.Collections;
import java.util.List;
import java.util.Set;
import java.util.function.Consumer;
import kotlin.coroutines.Continuation;
import kotlin.coroutines.EmptyCoroutineContext;
import kotlin.jvm.JvmClassMappingKt;
import kotlin.jvm.functions.Function1;
import kotlinx.coroutines.BuildersKt;
import org.json.JSONObject;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
@RequiresApi(Build.VERSION_CODES.P)
final class HealthStore {
    private static final int PAGE = 1000;

    private final Context context;
    private final HealthConnectClient client;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    HealthStore(Context context) {
        this.context = context;
        client = HealthConnectClient.getOrCreate(context, HealthPlugin.PROVIDER);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    boolean may(String permission) throws InterruptedException {
        Set<String> granted = await(client.getPermissionController()::getGrantedPermissions);
        return granted.contains(permission);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    JSObject saveDay(String date, JSONObject values) throws InterruptedException {
        HealthDay day = new HealthDay(date);
        List<Record> records = day.records(values);
        await((done) -> client.insertRecords(records, done));
        if (records.stream().noneMatch(HydrationRecord.class::isInstance)) delete(HydrationRecord.class, day.waterId());
        return new JSObject();
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    JSObject removeDay(String date) throws InterruptedException {
        HealthDay day = new HealthDay(date);
        delete(NutritionRecord.class, day.foodId());
        delete(HydrationRecord.class, day.waterId());
        return new JSObject();
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    JSObject readingsSince(String date) throws InterruptedException {
        Instant start = new HealthDay(date).start();
        if (!may(HealthPlugin.READ_WEIGHT)) throw new SecurityException("not allowed");
        JSArray weight = new JSArray();
        JSArray bodyFat = new JSArray();
        forEachSince(start, WeightRecord.class, (record) ->
            weight.put(reading(record.getTime(), record.getZoneOffset(), record.getMetadata(), record.getWeight().getKilograms())));
        if (may(HealthPlugin.READ_BODY_FAT)) {
            forEachSince(start, BodyFatRecord.class, (record) ->
                bodyFat.put(reading(record.getTime(), record.getZoneOffset(), record.getMetadata(), record.getPercentage().getValue())));
        }
        return new JSObject().put("weight", weight).put("bodyFat", bodyFat);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private <T extends Record> void forEachSince(Instant start, Class<T> type, Consumer<T> use) throws InterruptedException {
        TimeRangeFilter time = TimeRangeFilter.after(start);
        String page = null;
        do {
            ReadRecordsRequest<T> request = new ReadRecordsRequest<>(
                JvmClassMappingKt.getKotlinClass(type), time, Collections.emptySet(), true, PAGE, page
            );
            ReadRecordsResponse<T> response = await((done) -> client.readRecords(request, done));
            response.getRecords().forEach(use);
            page = response.getPageToken();
        } while (page != null && !page.isEmpty());
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private JSObject reading(Instant time, ZoneOffset offset, Metadata from, double value) {
        ZoneId zone = offset == null ? ZoneId.systemDefault() : offset;
        String app = from.getDataOrigin().getPackageName();
        return new JSObject()
            .put("at", DateTimeFormatter.ISO_LOCAL_DATE_TIME.format(time.truncatedTo(ChronoUnit.SECONDS).atZone(zone)))
            .put("value", value)
            .put("id", app)
            .put("app", nameOf(app));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private String nameOf(String app) {
        PackageManager apps = context.getPackageManager();
        try {
            return apps.getApplicationInfo(app, 0).loadLabel(apps).toString();
        } catch (PackageManager.NameNotFoundException e) {
            return app;
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void delete(Class<? extends Record> type, String id) throws InterruptedException {
        await((done) -> client.deleteRecords(
            JvmClassMappingKt.getKotlinClass(type), Collections.emptyList(), Collections.singletonList(id), done
        ));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    @SuppressWarnings("unchecked")
    private static <T> T await(Function1<Continuation<T>, Object> question) throws InterruptedException {
        return (T) BuildersKt.runBlocking(
            EmptyCoroutineContext.INSTANCE, (scope, done) -> question.invoke((Continuation<T>) done)
        );
    }
}
