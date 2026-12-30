package io.github.oktylab.portion;

interface ScanScreen {
    void onCamera(boolean hasLight, boolean hasOther);

    void onLight(boolean isOn);

    void onNoCamera();
}
