package io.tlon.landscape

import androidx.activity.ComponentActivity
import androidx.lifecycle.lifecycleScope
import androidx.window.layout.FoldingFeature
import androidx.window.layout.WindowInfoTracker
import androidx.window.layout.WindowMetricsCalculator
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.launch

/** A separating, vertical fold gives each pane its own page. A flat display,
 * a horizontal fold or a window with no fold uses normal responsive sizing. */
class BookFoldModule(context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context), LifecycleEventListener {
    override fun getName() = "TlonBookFold"

    private var observation: Job? = null

    @ReactMethod
    fun setObserving(enabled: Boolean) {
        val context = reactApplicationContext
        context.runOnUiQueueThread {
            if (enabled && context.hasActiveReactInstance()) {
                // React immediately delivers onHostResume for a visible activity.
                context.addLifecycleEventListener(this)
            } else {
                context.removeLifecycleEventListener(this)
                stop()
            }
        }
    }

    override fun onHostResume() {
        stop()
        val context = reactApplicationContext
        val activity = context.currentActivity as? ComponentActivity ?: return
        observation = activity.lifecycleScope.launch {
            WindowInfoTracker.getOrCreate(activity).windowLayoutInfo(activity)
                .catch { publish(null) }
                .collect { info ->
                    val feature = info.displayFeatures.filterIsInstance<FoldingFeature>()
                        .firstOrNull { it.isSeparating && it.orientation == FoldingFeature.Orientation.VERTICAL }
                    publish(feature)
                }
        }
    }

    private fun publish(fold: FoldingFeature?) {
        val context = reactApplicationContext
        val activity = context.currentActivity ?: return
        if (!context.hasActiveReactInstance()) return
        val bounds = fold?.bounds
        val event = bounds?.let {
            val scale = activity.resources.displayMetrics.density.toDouble()
            val window = WindowMetricsCalculator.getOrCreate().computeCurrentWindowMetrics(activity)
            Arguments.createMap().apply {
                putDouble("left", it.left / scale)
                putDouble("right", it.right / scale)
                putDouble("width", window.bounds.width() / scale)
            }
        }
        context.emitDeviceEvent("tlonBookFold", event)
    }

    private fun stop() {
        observation?.cancel()
        observation = null
    }

    override fun onHostPause() = stop()
    override fun onHostDestroy() = stop()

    override fun invalidate() {
        reactApplicationContext.removeLifecycleEventListener(this)
        reactApplicationContext.runOnUiQueueThread { stop() }
        super.invalidate()
    }
}
