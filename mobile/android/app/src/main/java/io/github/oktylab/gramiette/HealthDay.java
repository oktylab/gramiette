package io.github.oktylab.gramiette;

import android.os.Build;
import androidx.annotation.RequiresApi;
import androidx.health.connect.client.records.HydrationRecord;
import androidx.health.connect.client.records.MealType;
import androidx.health.connect.client.records.NutritionRecord;
import androidx.health.connect.client.records.Record;
import androidx.health.connect.client.records.metadata.Metadata;
import androidx.health.connect.client.units.Energy;
import androidx.health.connect.client.units.Mass;
import androidx.health.connect.client.units.Volume;
import java.time.DateTimeException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.function.DoubleFunction;
import org.json.JSONObject;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
@RequiresApi(Build.VERSION_CODES.P)
final class HealthDay {

    private final LocalDate date;
    private final ZoneId zone = ZoneId.systemDefault();

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    HealthDay(String date) {
        try {
            this.date = LocalDate.parse(date);
        } catch (DateTimeException e) {
            throw new IllegalArgumentException("date is needed", e);
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    String foodId() {
        return "gramiette-" + date + "-nutrition";
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    String waterId() {
        return "gramiette-" + date + "-water";
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    Instant start() {
        return date.atStartOfDay(zone).toInstant();
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    Instant end(Instant now) {
        Instant midnight = date.plusDays(1).atStartOfDay(zone).toInstant();
        if (!midnight.isAfter(now)) return midnight;
        Instant earliest = start().plusSeconds(60);
        return now.isAfter(earliest) ? now : earliest;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    List<Record> records(JSONObject values) {
        Instant now = Instant.now();
        Instant start = start();
        Instant end = end(now);
        List<Record> records = new ArrayList<>();
        records.add(food(values, start, end, Metadata.manualEntry(foodId(), now.toEpochMilli())));
        Volume water = amount(values, "water", Volume::milliliters);
        if (water != null) {
            Metadata from = Metadata.manualEntry(waterId(), now.toEpochMilli());
            records.add(new HydrationRecord(start, zone.getRules().getOffset(start), end, zone.getRules().getOffset(end), water, from));
        }
        return records;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private NutritionRecord food(JSONObject values, Instant start, Instant end, Metadata from) {
        Mass caffeine = amount(values, "caffeine", Mass::milligrams);
        Energy energy = amount(values, "energy", Energy::kilocalories);
        Mass fibre = amount(values, "fibre", Mass::grams);
        Mass protein = amount(values, "protein", Mass::grams);
        Mass saturatedFat = amount(values, "saturatedFat", Mass::grams);
        Mass sodium = amount(values, "sodium", Mass::milligrams);
        Mass sugar = amount(values, "sugars", Mass::grams);
        Mass carbohydrate = amount(values, "carbohydrate", Mass::grams);
        Mass fat = amount(values, "fat", Mass::grams);
        return new NutritionRecord(
            start,
            zone.getRules().getOffset(start),
            end,
            zone.getRules().getOffset(end),
            from,
 null,
            caffeine,
 null,
            energy,
 null, null, null, null, null,
            fibre,
 null, null, null, null,
 null, null, null, null,
 null, null, null, null, null,
            protein,
 null,
            saturatedFat,
 null,
            sodium,
            sugar,
 null,
            carbohydrate,
            fat,
 null, null,
 null, null, null, null, null, null, null,
 null,
            "Gramiette",
            MealType.MEAL_TYPE_UNKNOWN
        );
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static <T> T amount(JSONObject values, String name, DoubleFunction<T> unit) {
        double amount = values.optDouble(name, 0);
        return amount > 0 ? unit.apply(amount) : null;
    }
}
