package io.github.oktylab.portion;

import android.content.Context;
import android.text.TextUtils;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

final class RouteLog {
    private static final String NAME = "route.csv";

    final String id;
    private final File file;
    private final List<String> lines = new ArrayList<>();

    private RouteLog(File file, String id) {
        this.file = file;
        this.id = id;
    }

    static RouteLog open(Context context, String id) throws IOException {
        RouteLog log = known(context, id);
        if (log != null) return log;
        RouteLog fresh = new RouteLog(new File(context.getFilesDir(), NAME), id);
        try (FileOutputStream out = new FileOutputStream(fresh.file)) {
            out.write((id + "\n").getBytes(StandardCharsets.UTF_8));
        }
        return fresh;
    }

    static RouteLog known(Context context, String id) throws IOException {
        File file = new File(context.getFilesDir(), NAME);
        if (!file.exists()) return null;
        try (BufferedReader in = new BufferedReader(new InputStreamReader(new FileInputStream(file), StandardCharsets.UTF_8))) {
            if (!id.equals(in.readLine())) return null;
            RouteLog log = new RouteLog(file, id);
            for (String line = in.readLine(); line != null; line = in.readLine()) log.lines.add(line);
            return log;
        }
    }

    List<String> lines() {
        return lines;
    }

    void add(String line) throws IOException {
        try (FileOutputStream out = new FileOutputStream(file, true)) {
            out.write((line + "\n").getBytes(StandardCharsets.UTF_8));
        }
        lines.add(line);
    }

    String after(int known) {
        return known >= lines.size() ? "" : TextUtils.join("\n", lines.subList(Math.max(0, known), lines.size()));
    }
}
