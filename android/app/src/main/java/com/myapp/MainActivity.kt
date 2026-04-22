package com.myapp

import android.content.Intent
import android.media.projection.MediaProjectionManager
import android.os.Bundle
import androidx.core.content.getSystemService
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.WritableMap
import com.facebook.react.bridge.Arguments
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import com.facebook.react.modules.core.DeviceEventManagerModule

class MainActivity : ReactActivity() {

  private val SCREEN_CAPTURE_REQUEST_CODE = 1001
  private var mediaProjectionManager: MediaProjectionManager? = null

  /**
   * Returns the name of the main component registered from JavaScript.
   */
  override fun getMainComponentName(): String = "RemoteClient"

  /**
   * Returns the instance of the [ReactActivityDelegate].
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    
    // Initialize MediaProjection for screen capture
    mediaProjectionManager = getSystemService<MediaProjectionManager>()
  }

  /**
   * Request screen capture permission
   * Called from JS via native module
   */
  fun requestScreenCapture() {
    val captureIntent = mediaProjectionManager!!.createScreenCaptureIntent()
    startActivityForResult(captureIntent, SCREEN_CAPTURE_REQUEST_CODE)
  }

  override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
    super.onActivityResult(requestCode, resultCode, data)
    
    if (requestCode == SCREEN_CAPTURE_REQUEST_CODE) {
      // Send result to JS
      val reactContext = reactNativeHost.reactInstanceManager.currentReactContext
      if (reactContext != null) {
        val params: WritableMap = Arguments.createMap().apply {
          putInt("resultCode", resultCode)
          putString("data", data?.toUri(0))
        }
        reactContext
          .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
          .emit("ScreenCaptureResult", params)
      }
    }
  }
}

