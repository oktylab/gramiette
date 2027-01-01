package io.github.oktylab.gramiette;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.io.RandomAccessFile;
import java.nio.charset.StandardCharsets;
import java.util.NavigableMap;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
final class LogFile {
    private static final int WINDOW = 16 * 1024;
    private static final int TAIL = 64 * 1024;
    private static final String TIME_AFTER = "{\"at\":\"";
    private static final int TIME_LETTERS = 24;

    private final File file;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    LogFile(File file) {
        this.file = file;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    void pieces(long every, NavigableMap<Long, Long> pieces) throws IOException {
        if (!file.exists()) return;
        try (RandomAccessFile in = new RandomAccessFile(file, "r")) {
            long at = 0;
            while (at < in.length()) {
                long moment = LogLine.momentOf(timeAt(in, at));
                long piece = moment - Math.floorMod(moment, every);
                long end = Math.max(startOf(in, piece + every, at), lineAfter(in, at + 1));
                if (moment > 0) pieces.merge(piece, end - at, Long::sum);
                at = end;
            }
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    void copy(long from, long to, OutputStream out) throws IOException {
        if (!file.exists()) return;
        try (RandomAccessFile in = new RandomAccessFile(file, "r")) {
            long start = startOf(in, from, 0);
            copyRange(in, start, startOf(in, to, start), out);
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    void remove(long from, long to) throws IOException {
        if (!file.exists()) return;
        File rest = new File(file.getPath() + ".part");
        try (RandomAccessFile in = new RandomAccessFile(file, "r"); OutputStream out = new FileOutputStream(rest)) {
            long start = startOf(in, from, 0);
            copyRange(in, 0, start, out);
            copyRange(in, startOf(in, to, start), in.length(), out);
        }
        if (!rest.renameTo(file)) throw new IOException("the logs stay as they were");
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    void tail(OutputStream out) throws IOException {
        if (!file.exists()) return;
        try (RandomAccessFile in = new RandomAccessFile(file, "r")) {
            copyRange(in, lineAfter(in, Math.max(0, in.length() - TAIL)), in.length(), out);
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static void copyRange(RandomAccessFile in, long from, long to, OutputStream out) throws IOException {
        byte[] some = new byte[WINDOW * 4];
        in.seek(from);
        for (long left = to - from; left > 0; ) {
            int count = in.read(some, 0, (int) Math.min(some.length, left));
            if (count < 0) return;
            out.write(some, 0, count);
            left -= count;
        }
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static long startOf(RandomAccessFile in, long moment, long from) throws IOException {
        String time = LogLine.timeOf(moment);
        long low = from;
        long high = in.length();
        while (high - low > WINDOW) {
            long start = lineAfter(in, (low + high) / 2);
            if (start >= high) break;
            if (timeAt(in, start).compareTo(time) < 0) low = lineAfter(in, start + 1);
            else high = start;
        }
        while (low < high && timeAt(in, low).compareTo(time) < 0) low = lineAfter(in, low + 1);
        return low;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static long lineAfter(RandomAccessFile in, long at) throws IOException {
        if (at <= 0) return 0;
        byte[] some = new byte[1024];
        long from = at - 1;
        in.seek(from);
        for (int count = in.read(some); count > 0; count = in.read(some)) {
            for (int i = 0; i < count; i++) if (some[i] == '\n') return from + i + 1;
            from += count;
        }
        return in.length();
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    private static String timeAt(RandomAccessFile in, long start) throws IOException {
        byte[] some = new byte[TIME_AFTER.length() + TIME_LETTERS];
        in.seek(start);
        int count = Math.max(0, in.read(some));
        String line = new String(some, 0, count, StandardCharsets.UTF_8);
        return count == some.length && line.startsWith(TIME_AFTER) ? line.substring(TIME_AFTER.length()) : "";
    }
}
