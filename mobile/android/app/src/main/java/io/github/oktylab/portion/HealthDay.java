package io.github.oktylab.portion;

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

/**
 * A day of the diary as Health Connect keeps it: one record with all the food, one with all the water.
 * Their ids come from the date alone, and Health Connect replaces a record when one with the same id and a
 * later version arrives.
 */
@RequiresApi(Build.VERSION_CODES.P)
final class HealthDay {

    private static final int SHORTEST_S = 60;

    private final LocalDate date;
    private final ZoneId zone = ZoneId.systemDefault();

    HealthDay(String date) {
        try {
            this.date = LocalDate.parse(date);
        } catch (DateTimeException e) {
            throw new IllegalArgumentException("date is needed", e);
        }
    }

    String foodId() {
        return "portion-" + date + "-nutrition";
    }

    String waterId() {
        return "portion-" + date + "-water";
    }

    Instant start() {
        return date.atStartOfDay(zone).toInstant();
    }

    /** Midnight, or now while the day lasts: Health Connect refuses what lies ahead. */
    private Instant end(Instant now) {
        Instant midnight = date.plusDays(1).atStartOfDay(zone).toInstant();
        if (!midnight.isAfter(now)) return midnight;
        Instant earliest = start().plusSeconds(SHORTEST_S);
        return now.isAfter(earliest) ? now : earliest;
    }

    /** Without water there is one record. */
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

    /** The constructor has no names in Java: 42 nutrients in the order of the alphabet, most of them not known here. */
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
            /* biotin */ null,
            caffeine,
            /* calcium */ null,
            energy,
            /* energy from fat, chloride, cholesterol, chromium, copper */ null, null, null, null, null,
            fibre,
            /* folate, folic acid, iodine, iron */ null, null, null, null,
            /* magnesium, manganese, molybdenum, monounsaturated fat */ null, null, null, null,
            /* niacin, pantothenic acid, phosphorus, polyunsaturated fat, potassium */ null, null, null, null, null,
            protein,
            /* riboflavin */ null,
            saturatedFat,
            /* selenium */ null,
            sodium,
            sugar,
            /* thiamin */ null,
            carbohydrate,
            fat,
            /* trans fat, unsaturated fat */ null, null,
            /* vitamins A, B12, B6, C, D, E, K */ null, null, null, null, null, null, null,
            /* zinc */ null,
            "Gramiette",
            MealType.MEAL_TYPE_UNKNOWN
        );
    }

    /** Null, which is "not known" to Health Connect, unless there is some of it. */
    private static <T> T amount(JSONObject values, String name, DoubleFunction<T> unit) {
        double amount = values.optDouble(name, 0);
        return amount > 0 ? unit.apply(amount) : null;
    }
}
