package com.dodar.chess;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Build;
import android.view.WindowInsets;
import android.widget.FrameLayout;
import android.util.Log;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

public final class MainActivity extends Activity {
    private static final String ORIGIN = "appassets.androidplatform.net";
    private WebView web;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(38, 37, 34));
        getWindow().setNavigationBarColor(Color.rgb(38, 37, 34));
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(38, 37, 34));
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(true);
        web.addJavascriptInterface(new Bridge(), "DodarAndroid");
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onConsoleMessage(android.webkit.ConsoleMessage m) {
                Log.d("DodarChess", m.message() + " @" + m.lineNumber());
                return true;
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                Uri uri = req.getUrl();
                String path = uri.getPath();
                if (!"https".equals(uri.getScheme()) || !ORIGIN.equals(uri.getHost()) ||
                    path == null || !path.startsWith("/assets/")) return reject();
                String file = path.substring("/assets/".length());
                if (file.contains("..") || file.startsWith("/") || file.contains("\\")) return reject();
                try {
                    InputStream stream = getAssets().open(file);
                    WebResourceResponse response = new WebResourceResponse(mime(file), "UTF-8", stream);
                    response.setResponseHeaders(java.util.Collections.singletonMap("Access-Control-Allow-Origin", "*"));
                    return response;
                } catch (Exception ex) {
                    Log.e("DodarChess", "Asset missing: " + file, ex);
                    return reject();
                }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri uri = req.getUrl();
                return !("https".equals(uri.getScheme()) && ORIGIN.equals(uri.getHost()));
            }
        });
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(38, 37, 34));
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        if (Build.VERSION.SDK_INT >= 30) {
            // Android 15 enforces edge-to-edge for target SDK 35. Keep the
            // actual WebView inside system bars and landscape cutouts.
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets bars = insets.getInsets(
                    WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                android.graphics.Insets ime = insets.getInsets(WindowInsets.Type.ime());
                view.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, ime.bottom));
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(root);
        root.requestApplyInsets();
        web.loadUrl("https://" + ORIGIN + "/assets/index.html");
    }

    private static String mime(String file) {
        if (file.endsWith(".js") || file.endsWith(".mjs")) return "text/javascript";
        if (file.endsWith(".wasm")) return "application/wasm";
        if (file.endsWith(".css")) return "text/css";
        if (file.endsWith(".json")) return "application/json";
        if (file.endsWith(".svg")) return "image/svg+xml";
        return "text/html";
    }
    private static WebResourceResponse reject() {
        return new WebResourceResponse("text/plain", "UTF-8",
            new ByteArrayInputStream(new byte[0]));
    }

    public final class Bridge {
        @JavascriptInterface public void sharePgn(String pgn) {
            runOnUiThread(() -> {
                Intent intent = new Intent(Intent.ACTION_SEND);
                intent.setType("text/plain");
                intent.putExtra(Intent.EXTRA_TEXT, pgn);
                startActivity(Intent.createChooser(intent, "Поделиться партией"));
            });
        }
        @JavascriptInterface public void keepAwake(boolean keep) {
            runOnUiThread(() -> {
                if (keep) getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }
    }

    @Override public void onBackPressed() {
        if (web != null) web.evaluateJavascript("window.dodarBack && window.dodarBack()", null);
        else super.onBackPressed();
    }
    @Override protected void onDestroy() {
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }
}
