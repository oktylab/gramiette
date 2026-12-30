package io.github.oktylab.portion;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Predicate;

final class PageFiles {
    private final Predicate<String> isFile;
    private final Map<String, String> found = new ConcurrentHashMap<>();

    PageFiles(Predicate<String> isFile) {
        this.isFile = isFile;
    }

    String forAddress(String address) {
        return found.computeIfAbsent(address, this::look);
    }

    private String look(String address) {
        if (address.contains("..")) return address;
        String shared = address.replaceFirst("^/recipes/[^/.]*", "/recipes/_");
        List<String> candidates = Arrays.asList(address, page(address), shared, page(shared));
        for (String file : candidates) if (isFile.test(file)) return file;
        return address;
    }

    private static String page(String address) {
        boolean hasEnding = address.lastIndexOf('.') > address.lastIndexOf('/');
        return hasEnding ? address : address + ".html";
    }
}
