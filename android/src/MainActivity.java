package com.wawrzenieck.dailyo;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class MainActivity extends Activity {
    private static final String HOST = "dailyo.local";
    private static final String ORIGIN = "https://" + HOST;
    private static final int SURFACE = Color.rgb(16, 12, 25);
    private static final int PICK_BACKUP = 4201;
    private static final int CREATE_BACKUP = 4202;
    private static final int BACKUP_LIMIT = 2 * 1024 * 1024;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final ExecutorService fileTasks = Executors.newSingleThreadExecutor();
    private WebView web;
    private String pendingExport;
    private boolean pickerOpen;
    private boolean pageReady;
    private Runnable pendingResult;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (state != null) {
            pendingExport = state.getString("pendingExport");
            pickerOpen = state.getBoolean("pickerOpen");
        }

        web = new WebView(this);
        web.setBackgroundColor(SURFACE);
        web.setVerticalScrollBarEnabled(false);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setJavaScriptCanOpenWindowsAutomatically(false);
        web.addJavascriptInterface(new BackupBridge(), "DailyoAndroid");
        web.setWebViewClient(new LocalAssets());

        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        installInsets();
        setContentView(web);
        web.requestApplyInsets();

        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::handleBack);
        }
        web.loadUrl(ORIGIN + "/index.html");
    }

    private void installInsets() {
        if (Build.VERSION.SDK_INT < 30) {
            getWindow().setStatusBarColor(SURFACE);
            getWindow().setNavigationBarColor(SURFACE);
            return;
        }

        getWindow().setDecorFitsSystemWindows(false);
        getWindow().getDecorView().setBackgroundColor(SURFACE);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarContrastEnforced(false);
        WindowInsetsController controller = getWindow().getInsetsController();
        if (controller != null) {
            controller.setSystemBarsAppearance(0,
                    WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                            | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
        }
        web.setOnApplyWindowInsetsListener((view, insets) -> {
            int types = WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout();
            android.graphics.Insets bars = insets.getInsets(types);
            android.graphics.Insets keyboard = insets.getInsets(WindowInsets.Type.ime());
            view.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, keyboard.bottom));
            return WindowInsets.CONSUMED;
        });
    }

    private String deviceLocale() {
        return getResources().getConfiguration().getLocales().get(0).toLanguageTag();
    }

    @Override
    public void onConfigurationChanged(Configuration configuration) {
        super.onConfigurationChanged(configuration);
        if (web != null) {
            web.evaluateJavascript("window.dailyoSetDeviceLocale?.(" + JSONObject.quote(deviceLocale()) + ")", null);
        }
    }

    @Override
    public void onBackPressed() {
        handleBack();
    }

    private void handleBack() {
        web.evaluateJavascript("window.dailyoBack?.() === true", handled -> {
            if (!"true".equals(handled) && !isFinishing()) finish();
        });
    }

    @Override
    protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        state.putString("pendingExport", pendingExport);
        state.putBoolean("pickerOpen", pickerOpen);
    }

    @Override
    protected void onDestroy() {
        fileTasks.shutdown();
        if (web != null) {
            web.removeJavascriptInterface("DailyoAndroid");
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    private final class LocalAssets extends WebViewClient {
        @Override
        public void onPageFinished(WebView view, String url) {
            if (!url.equals(ORIGIN + "/index.html")) return;
            pageReady = true;
            if (pendingResult != null) {
                Runnable delivery = pendingResult;
                pendingResult = null;
                delivery.run();
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return true;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if (!"https".equals(url.getScheme()) || !HOST.equals(url.getHost())) return unavailable();
            String path = url.getPath();
            if ("/device.js".equals(path)) {
                byte[] script = ("window.dailyoDeviceLocale = " + JSONObject.quote(deviceLocale()) + ";")
                        .getBytes(StandardCharsets.UTF_8);
                return new WebResourceResponse("text/javascript", "utf-8", new ByteArrayInputStream(script));
            }
            String mime;
            String encoding = null;
            switch (path == null ? "" : path) {
                case "/index.html": mime = "text/html"; encoding = "utf-8"; break;
                case "/style.css": mime = "text/css"; encoding = "utf-8"; break;
                case "/locale.js":
                case "/routine.js":
                case "/app.js": mime = "text/javascript"; encoding = "utf-8"; break;
                case "/art.png": mime = "image/png"; break;
                case "/fonts/Manrope.ttf": mime = "font/ttf"; break;
                default: return unavailable();
            }
            try {
                return new WebResourceResponse(mime, encoding, getAssets().open(path.substring(1)));
            } catch (IOException error) {
                return unavailable();
            }
        }

        private WebResourceResponse unavailable() {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                    null, new ByteArrayInputStream(new byte[0]));
        }
    }

    public final class BackupBridge {
        @JavascriptInterface
        public void exportBackup(String mode, String json) {
            if (json == null || !("save".equals(mode) || "share".equals(mode))) return;
            ui.post(() -> {
                if (pickerOpen || isFinishing() || isDestroyed()) return;
                byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
                if (bytes.length > BACKUP_LIMIT) {
                    notifyPage("error", null);
                    return;
                }
                pickerOpen = true;
                stageExport(mode, bytes);
            });
        }

        @JavascriptInterface
        public void importBackup() {
            ui.post(() -> {
                if (pickerOpen || isFinishing() || isDestroyed()) return;
                Intent choose = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
                choose.setType("*/*");
                pickerOpen = true;
                try {
                    startActivityForResult(choose, PICK_BACKUP);
                } catch (RuntimeException error) {
                    pickerOpen = false;
                    notifyPage("invalid", null);
                }
            });
        }
    }

    private void stageExport(String mode, byte[] data) {
        fileTasks.execute(() -> {
            try {
                String stamp = new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).format(new Date());
                String name = "Dailyo-" + stamp + ".json";
                String token = UUID.randomUUID().toString();
                File target = BackupProvider.backupFile(this, token, name);
                if (!target.getParentFile().mkdirs()) throw new IOException("Cannot create backup cache");
                Files.write(target.toPath(), data);
                ui.post(() -> presentExport(mode, token, name));
            } catch (IOException error) {
                ui.post(() -> {
                    pickerOpen = false;
                    notifyPage("error", null);
                });
            }
        });
    }

    private void presentExport(String mode, String token, String name) {
        if (isFinishing() || isDestroyed()) return;
        try {
            if ("share".equals(mode)) {
                Uri uri = new Uri.Builder().scheme("content").authority(getPackageName() + ".backups")
                        .appendPath(token).appendPath(name).build();
                Intent send = new Intent(Intent.ACTION_SEND).setType("application/json");
                send.putExtra(Intent.EXTRA_STREAM, uri);
                send.setClipData(ClipData.newRawUri(name, uri));
                send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                startActivity(Intent.createChooser(send, null));
                pickerOpen = false;
            } else {
                pendingExport = token + "/" + name;
                Intent create = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
                create.setType("application/json").putExtra(Intent.EXTRA_TITLE, name);
                startActivityForResult(create, CREATE_BACKUP);
            }
        } catch (RuntimeException error) {
            pendingExport = null;
            pickerOpen = false;
            notifyPage("error", null);
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != PICK_BACKUP && request != CREATE_BACKUP) return;
        pickerOpen = false;
        String staged = pendingExport;
        if (request == CREATE_BACKUP) pendingExport = null;
        Uri uri = data == null ? null : data.getData();
        if (result != RESULT_OK || uri == null) return;
        if (request == PICK_BACKUP) fileTasks.execute(() -> readBackup(uri));
        else fileTasks.execute(() -> saveBackup(uri, staged));
    }

    private void readBackup(Uri uri) {
        try (InputStream stream = getContentResolver().openInputStream(uri);
                ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
            if (stream == null) throw new IOException("No readable document");
            byte[] buffer = new byte[8192];
            int count;
            while ((count = stream.read(buffer)) != -1) {
                if (bytes.size() + count > BACKUP_LIMIT) throw new IOException("Backup is too large");
                bytes.write(buffer, 0, count);
            }
            notifyPage("read", new String(bytes.toByteArray(), StandardCharsets.UTF_8));
        } catch (IOException | RuntimeException error) {
            notifyPage("invalid", null);
        }
    }

    private void saveBackup(Uri uri, String staged) {
        try {
            if (staged == null) throw new IOException("Missing staged document");
            String[] parts = staged.split("/", 2);
            File source = BackupProvider.backupFile(this, parts[0], parts[1]);
            try (OutputStream output = getContentResolver().openOutputStream(uri, "wt")) {
                if (output == null) throw new IOException("No writable document");
                Files.copy(source.toPath(), output);
            }
            notifyPage("saved", null);
        } catch (IOException | RuntimeException error) {
            notifyPage("error", null);
        }
    }

    private void notifyPage(String status, String raw) {
        ui.post(() -> {
            if (web == null || isDestroyed()) return;
            String script = "window.dailyoBackupResult?.(" + JSONObject.quote(status) + ","
                    + (raw == null ? "null" : JSONObject.quote(raw)) + ")";
            if (pageReady) web.evaluateJavascript(script, null);
            else pendingResult = () -> web.evaluateJavascript(script, null);
        });
    }
}
