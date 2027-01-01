package io.github.oktylab.gramiette;

import java.io.BufferedOutputStream;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.io.RandomAccessFile;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.function.Consumer;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
final class RecordingFile {
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    static final class Piece {
        final String text;
        final long to;

        private Piece(String text, long to) {
            this.text = text;
            this.to = to;
        }
    }

    private static final String NAME = "recording.ndjson";
    private static final String OLD_NAME = "route.csv";
    private static final int PIECE = 2 * 1024 * 1024;
    private static final Pattern MOMENT = Pattern.compile("\"timestamp\":(\\d+)\\d{9}\\D");

    final File file;
    final boolean isNew;
    private final String id;
    private OutputStream out;
    private long length;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private RecordingFile(File folder, String id, boolean isNew) throws IOException {
        file = new File(folder, NAME);
        this.id = id;
        this.isNew = isNew;
        length = isNew ? 0 : wholeLines(file);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    static RecordingFile open(File folder, String id) throws IOException {
        RecordingFile known = known(folder, id);
        RecordingFile open = known == null ? new RecordingFile(folder, id, true) : known;
        try (RandomAccessFile cut = new RandomAccessFile(open.file, "rw")) {
            cut.setLength(open.length);
        }
        open.out = new BufferedOutputStream(new FileOutputStream(open.file, true), 64 * 1024);
        if (open.isNew) {
            new File(folder, OLD_NAME).delete();
            open.add(id);
            open.flush();
        }
        return open;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    static RecordingFile known(File folder, String id) throws IOException {
        File file = new File(folder, NAME);
        if (!file.exists()) return null;
        try (BufferedReader in = reader(file)) {
            if (!id.equals(in.readLine())) return null;
        }
        RecordingFile known = new RecordingFile(folder, id, false);
        return known.length == 0 ? null : known;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    synchronized void add(String line) throws IOException {
        if (out == null) return;
        byte[] bytes = (line + "\n").getBytes(StandardCharsets.UTF_8);
        out.write(bytes);
        length += bytes.length;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    synchronized void flush() throws IOException {
        if (out != null) out.flush();
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    synchronized void close() throws IOException {
        if (out != null) out.close();
        out = null;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    synchronized long length() {
        return length;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    synchronized Piece read(long from) throws IOException {
        flush();
        long start = Math.max(from, id.getBytes(StandardCharsets.UTF_8).length + 1);
        byte[] bytes = new byte[(int) Math.max(0, Math.min(PIECE, length - start))];
        try (RandomAccessFile in = new RandomAccessFile(file, "r")) {
            in.seek(start);
            in.readFully(bytes);
        }
        int whole = bytes.length;
        while (whole > 0 && bytes[whole - 1] != '\n') whole--;
        return new Piece(forPage(new String(bytes, 0, whole, StandardCharsets.UTF_8).split("\n")), start + whole);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    void each(Consumer<String> take) throws IOException {
        try (BufferedReader in = reader(file)) {
            in.readLine();
            for (String line = in.readLine(); line != null; line = in.readLine()) take.accept(line);
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static String forPage(String[] lines) {
        Deque<String> kept = new ArrayDeque<>();
        String after = "";
        for (int i = lines.length - 1; i >= 0; i--) {
            String line = lines[i];
            if (line.isEmpty() || (line.startsWith("{\"nmea\"") && !line.contains("GGA,"))) continue;
            if (line.startsWith("{\"compass\"")) {
                String second = secondOf(line);
                if (second.equals(after)) continue;
                after = second;
            }
            kept.addFirst(line + "\n");
        }
        return String.join("", kept);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static String secondOf(String line) {
        Matcher moment = MOMENT.matcher(line);
        return moment.find() ? moment.group(1) : line;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static BufferedReader reader(File file) throws IOException {
        return new BufferedReader(new InputStreamReader(new FileInputStream(file), StandardCharsets.UTF_8));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static long wholeLines(File file) throws IOException {
        try (RandomAccessFile in = new RandomAccessFile(file, "r")) {
            long end = in.length();
            byte[] last = new byte[(int) Math.min(64 * 1024, end)];
            in.seek(end - last.length);
            in.readFully(last);
            int cut = 0;
            while (cut < last.length && last[last.length - 1 - cut] != '\n') cut++;
            return end - cut;
        }
    }
}
