package io.github.oktylab.gramiette;

import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.ByteArrayOutputStream;
import java.io.EOFException;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.NavigableMap;
import java.util.TreeMap;
import java.util.zip.GZIPInputStream;
import java.util.zip.GZIPOutputStream;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
final class LogFile {
    private static final int WINDOW = 64 * 1024;
    private static final int MINUTE_LETTERS = 16;
    private static final byte[] INDEX_HEAD = { 0x1f, (byte) 0x8b, 8, 16, 0, 0, 0, 0, 0, (byte) 0xff };
    private static final byte[] INDEX_END = { 3, 0, 0, 0, 0, 0, 0, 0, 0, 0 };

    final File file;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    LogFile(File file) {
        this.file = file;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    boolean isPacked() {
        return file.getName().endsWith(".gz");
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    NavigableMap<Long, Long> minutes() throws IOException {
        if (!isPacked()) return minutesWithout(LogSpan.NOTHING);
        try (InputStream in = open()) {
            return indexIn(in);
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    void copy(LogSpan span, OutputStream out) throws IOException {
        NavigableMap<Long, Long> minutes = minutes();
        if (!span.hasSome(minutes)) return;
        if (isPacked() && span.hasAll(minutes)) copyPacked(out);
        else pack(span, true, out);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    void remove(LogSpan span) throws IOException {
        NavigableMap<Long, Long> minutes = minutes();
        if (!span.hasSome(minutes)) return;
        NavigableMap<Long, Long> rest = span.hasAll(minutes) ? new TreeMap<>() : minutesWithout(span);
        if (rest.isEmpty()) {
            if (!file.delete()) throw new IOException("the logs stay as they were");
            return;
        }
        File cut = new File(file.getPath() + ".cut");
        if (isPacked()) packWithout(span, rest, cut);
        else try (FileOutputStream out = new FileOutputStream(cut)) {
            write(span, false, out);
            out.getFD().sync();
        }
        if (!cut.renameTo(file)) throw new IOException("the logs stay as they were");
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    void packInto(File packed) throws IOException {
        packWithout(LogSpan.NOTHING, minutes(), packed);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    LogLines lines() throws IOException {
        InputStream in = open();
        if (!isPacked()) return new LogLines(in);
        indexIn(in);
        return new LogLines(new GZIPInputStream(in, WINDOW));
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private InputStream open() throws IOException {
        return new BufferedInputStream(new FileInputStream(file), WINDOW);
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private NavigableMap<Long, Long> minutesWithout(LogSpan span) throws IOException {
        NavigableMap<Long, Long> minutes = new TreeMap<>();
        try (LogLines lines = lines()) {
            String said = "";
            long minute = 0;
            for (byte[] line = lines.next(); line != null; line = lines.next()) {
                if (span.has(lines.time()) || lines.time().isEmpty()) continue;
                String says = lines.time().substring(0, MINUTE_LETTERS);
                if (!says.equals(said)) minute = LogLine.momentOf(says + ":00.000Z");
                said = says;
                if (minute > 0) minutes.merge(minute, (long) line.length, Long::sum);
            }
        }
        return minutes;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void packWithout(LogSpan span, NavigableMap<Long, Long> minutes, File packed) throws IOException {
        try (FileOutputStream out = new FileOutputStream(packed)) {
            out.write(indexOf(minutes));
            pack(span, false, out);
            out.getFD().sync();
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void pack(LogSpan span, boolean isInside, OutputStream out) throws IOException {
        GZIPOutputStream packing = new GZIPOutputStream(out, WINDOW);
        write(span, isInside, packing);
        packing.finish();
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void write(LogSpan span, boolean isInside, OutputStream to) throws IOException {
        BufferedOutputStream out = new BufferedOutputStream(to, WINDOW);
        try (LogLines lines = lines()) {
            for (byte[] line = lines.next(); line != null; line = lines.next()) {
                if (span.has(lines.time()) == isInside) out.write(line);
            }
        }
        out.flush();
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private void copyPacked(OutputStream out) throws IOException {
        try (InputStream in = open()) {
            indexIn(in);
            byte[] some = new byte[WINDOW];
            for (int count = in.read(some); count >= 0; count = in.read(some)) out.write(some, 0, count);
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static byte[] indexOf(NavigableMap<Long, Long> minutes) throws IOException {
        StringBuilder said = new StringBuilder();
        for (Map.Entry<Long, Long> minute : minutes.entrySet()) {
            said.append(minute.getKey() / LogSpan.MINUTE).append(':').append(minute.getValue()).append(' ');
        }
        ByteArrayOutputStream index = new ByteArrayOutputStream();
        index.write(INDEX_HEAD);
        index.write(said.toString().getBytes(StandardCharsets.UTF_8));
        index.write(0);
        index.write(INDEX_END);
        return index.toByteArray();
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static NavigableMap<Long, Long> indexIn(InputStream in) throws IOException {
        for (byte wanted : INDEX_HEAD) if ((byte) in.read() != wanted) throw new IOException("no index of the minutes");
        ByteArrayOutputStream said = new ByteArrayOutputStream();
        for (int letter = in.read(); letter != 0; letter = in.read()) {
            if (letter < 0) throw new EOFException("the index of the minutes has no end");
            said.write(letter);
        }
        for (byte wanted : INDEX_END) if ((byte) in.read() != wanted) throw new IOException("no end of the index");
        NavigableMap<Long, Long> minutes = new TreeMap<>();
        for (String minute : said.toString("UTF-8").split(" ")) {
            int middle = minute.indexOf(':');
            if (middle < 0) continue;
            minutes.put(Long.parseLong(minute.substring(0, middle)) * LogSpan.MINUTE, Long.parseLong(minute.substring(middle + 1)));
        }
        return minutes;
    }
}
