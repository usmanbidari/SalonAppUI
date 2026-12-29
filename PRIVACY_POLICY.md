## Velvet Chair: Privacy policy

Welcome to the Velvet Chair app for Android!

Velvet Chair is a salon online booking app developed by Usman Bidari.

As an Android user and developer myself, I take privacy very seriously.  
I know how frustrating it is when apps collect your data without your knowledge.

### Data collected by the app

I hereby state, to the best of my knowledge and belief, that this app only collects the information strictly required to let you browse salon services, save your addresses, and book appointments. No unnecessary personal data is collected, sold, or shared with advertisers.

* **Account & booking details:** Information you provide directly (such as your name, email address, phone number, selected services, and appointment times) is used solely to manage your bookings and account.
* **Saved addresses:** Any addresses or map pins you choose to save for home/on-site salon services are stored only to fulfill your booking requests.
* **No camera or photo access:** The app does not access your device camera, photos, or media storage.
* **No ads or tracking:** No third-party advertising SDKs are present in the app.
* **Local data & deletion:** App preferences stored locally on your device can be erased by clearing the app's data or uninstalling it. To request deletion of your account and booking data, send an email to the address below.

### Explanation of permissions requested in the app

The list of permissions required by the app can be found in the `AndroidManifest.xml` file of the app.
<br/>

| Permission | Why it is required |
| :---: | --- |
| `android.permission.INTERNET` | Required to browse salon services, authenticate your account, load map locations, and create or manage online bookings. Automatically granted by the system; cannot be revoked by the user. |
| `android.permission.ACCESS_NETWORK_STATE` | Allows the app to check whether your device has an active internet connection before making booking or service requests, preventing errors when offline. Automatically granted by the system. |
| `android.permission.ACCESS_FINE_LOCATION` and `android.permission.ACCESS_COARSE_LOCATION` | Optional permissions. Must be granted by the user manually and can be revoked at any time from Settings. Required only if you choose to pinpoint your current location on the map when saving an address for salon services. You can still enter addresses manually without granting this permission. |
| `android.permission.POST_NOTIFICATIONS` | Optional permission (Android 13 and above). Must be granted by the user manually and can be revoked at any time from Settings. Used only to send booking confirmations, appointment reminders, and service status updates. |

<hr style="border:1px solid gray">

### Contact

If you find any security vulnerability that has been inadvertently caused by me, want to request deletion of your account/data, or have any questions regarding how the app protects your privacy, please send me an email, and I will surely try to fix it or help you.

Yours sincerely,  
Usman Bidari.  
Bengaluru, India.  
UsmanAhmedBidari@gmail.com
