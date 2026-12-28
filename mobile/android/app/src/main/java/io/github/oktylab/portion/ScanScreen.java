package io.github.oktylab.portion;

/** What the scanner's camera tells its screen, on the main thread. */
interface ScanScreen {

    void onCamera(boolean hasLight, boolean hasOther);

    void onLight(boolean isOn);

    void onNoCamera();
}
