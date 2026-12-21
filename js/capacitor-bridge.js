// ============================================================
// Capacitor Bridge - mMaps
// Menjembatani JavaScript dengan plugin native Android
// ============================================================

import { registerPlugin } from './capacitor-core.js';


// ============================================================
// Native GPS Plugin
// ============================================================

const NativeGps = registerPlugin('NativeGps');

window.NativeGps = NativeGps;

console.log('[Capacitor] NativeGps bridge siap:', NativeGps);

// ============================================================
// Native Compass Plugin
// ============================================================

const NativeCompass = registerPlugin('NativeCompass');

window.NativeCompass = NativeCompass;

console.log(
    '[Capacitor] NativeCompass bridge siap:',
    NativeCompass
);
// ============================================================
// Compass Gateway
//
// Android APK:
//     NativeCompass
//
// Browser / PWA:
//     deviceorientationabsolute
// ============================================================

window.MMapsCompass = {

    _listener: null,

    _native: false,

    _headingCallback: null,


    // --------------------------------------------------------
    // Apakah Native Compass tersedia?
    // --------------------------------------------------------

    isNativeAvailable: function () {

        return (
            typeof window.NativeCompass !== 'undefined' &&
            typeof window.NativeCompass.watchHeading === 'function'
        );
    },


    // --------------------------------------------------------
    // Memulai Compass
    // --------------------------------------------------------

    start: async function (onHeading, onError) {

        this._headingCallback = onHeading;


        // ====================================================
        // ANDROID / CAPACITOR
        // ====================================================

        if (this.isNativeAvailable()) {

            console.log(
                '[MMapsCompass] Menggunakan compass native Android'
            );

            try {

                this._listener =
                    await window.NativeCompass.addListener(
                        'headingUpdate',
                        function (data) {

                            const heading =
                                Number(data.heading);

                            console.log(
                                '[MMapsCompass] Native heading:',
                                heading
                            );

                            if (
                                typeof onHeading === 'function'
                            ) {
                                onHeading(heading);
                            }
                        }
                    );


                const result =
                    await window.NativeCompass.watchHeading();

                console.log(
                    '[MMapsCompass] Native compass started:',
                    result
                );

                this._native = true;

                return result;

            } catch (error) {

                console.error(
                    '[MMapsCompass] Native compass error:',
                    error
                );

                if (
                    typeof onError === 'function'
                ) {
                    onError(error);
                }

                throw error;
            }
        }


        // ====================================================
        // BROWSER / PWA FALLBACK
        // ====================================================

        console.log(
            '[MMapsCompass] Native compass tidak tersedia, menggunakan Web Compass'
        );


        this._native = false;


        // Untuk browser nanti kita sambungkan ke
        // deviceorientationabsolute yang sudah digunakan
        // aplikasi Anda.
        //
        // Jangan mengubah sistem compass lama dulu.
        //
        if (typeof onError === 'function') {

            onError(
                new Error(
                    'Web Compass fallback belum diaktifkan pada tahap ini'
                )
            );
        }
    },


    // --------------------------------------------------------
    // Menghentikan Compass
    // --------------------------------------------------------

    stop: async function () {

        console.log(
            '[MMapsCompass] Menghentikan compass'
        );


        if (this._native) {

            try {

                if (this._listener) {

                    await this._listener.remove();

                    this._listener = null;
                }


                if (
                    window.NativeCompass &&
                    typeof window.NativeCompass
                        .stopWatchingHeading === 'function'
                ) {

                    await window.NativeCompass
                        .stopWatchingHeading();
                }

            } catch (error) {

                console.warn(
                    '[MMapsCompass] Gagal menghentikan compass:',
                    error
                );
            }


            this._native = false;

            return;
        }
    }
};
// ============================================================
// GPS Gateway
//
// Fungsi ini menjadi satu pintu GPS untuk aplikasi.
//
// Android APK:
//     NativeGps
//
// Browser / PWA:
//     navigator.geolocation
//
// app.js nantinya cukup berkomunikasi dengan GPS Gateway.
// ============================================================

window.MMapsGPS = {

    // Apakah GPS native tersedia?
    isNativeAvailable: function () {
        return (
            typeof window.NativeGps !== 'undefined' &&
            typeof window.NativeGps.watchLocation === 'function'
        );
    },


    // --------------------------------------------------------
    // Memulai GPS
    // --------------------------------------------------------

    start: async function (onLocation, onError) {

        // ====================================================
        // ANDROID / CAPACITOR
        // ====================================================

        if (this.isNativeAvailable()) {

            console.log('[MMapsGPS] Menggunakan GPS native Android');

            try {

                // Simpan listener agar nanti bisa dihentikan
                this._listener = await window.NativeGps.addListener(
                    'locationUpdate',
                    function (location) {

                        console.log(
                            '[MMapsGPS] Native location:',
                            location
                        );

                        if (typeof onLocation === 'function') {
                            onLocation(location);
                        }
                    }
                );


                // Mulai watcher native
                const result =
                    await window.NativeGps.watchLocation();

                console.log(
                    '[MMapsGPS] Native GPS started:',
                    result
                );

                this._native = true;

                return result;

            } catch (error) {

                console.error(
                    '[MMapsGPS] Native GPS error:',
                    error
                );

                if (typeof onError === 'function') {
                    onError(error);
                }

                throw error;
            }
        }


        // ====================================================
        // BROWSER / PWA FALLBACK
        // ====================================================

        console.log(
            '[MMapsGPS] Native GPS tidak tersedia, menggunakan Web GPS'
        );

        if (!navigator.geolocation) {

            const error = new Error(
                'Geolocation tidak didukung oleh perangkat ini'
            );

            if (typeof onError === 'function') {
                onError(error);
            }

            throw error;
        }


        this._native = false;


        this._watchId =
            navigator.geolocation.watchPosition(

                function (position) {

                    const coords = position.coords;

                    const location = {

                        latitude: coords.latitude,

                        longitude: coords.longitude,

                        accuracy:
                            coords.accuracy ?? -1,

                        altitude:
                            coords.altitude ?? -1,

                        speed:
                            coords.speed ?? -1,

                        bearing:
                            coords.heading ?? -1
                    };


                    console.log(
                        '[MMapsGPS] Web location:',
                        location
                    );


                    if (typeof onLocation === 'function') {
                        onLocation(location);
                    }
                },


                function (error) {

                    console.error(
                        '[MMapsGPS] Web GPS error:',
                        error
                    );

                    if (typeof onError === 'function') {
                        onError(error);
                    }
                },


                {
                    enableHighAccuracy: true,

                    timeout: 15000,

                    maximumAge: 0
                }
            );
    },


    // --------------------------------------------------------
    // Menghentikan GPS
    // --------------------------------------------------------

    stop: async function () {

        console.log('[MMapsGPS] Menghentikan GPS');


        // Native Android
        if (this._native) {

            try {

                if (this._listener) {

                    await this._listener.remove();

                    this._listener = null;
                }


                if (
                    window.NativeGps &&
                    typeof window.NativeGps.stopWatchingLocation
                    === 'function'
                ) {

                    await window.NativeGps.stopWatchingLocation();
                }

            } catch (error) {

                console.warn(
                    '[MMapsGPS] Gagal menghentikan GPS native:',
                    error
                );
            }

            this._native = false;

            return;
        }


        // Browser
        if (
            this._watchId !== null &&
            this._watchId !== undefined
        ) {

            navigator.geolocation.clearWatch(
                this._watchId
            );

            this._watchId = null;
        }
    },


    // ID watcher browser
    _watchId: null,

    // Listener native
    _listener: null,

    // Menandakan apakah sedang menggunakan native GPS
    _native: false
};


// ============================================================
// TEST GPS NATIVE
// ============================================================

window.testNativeGps = async function () {

    try {

        console.log(
            '[NativeGps] Memanggil GPS native...'
        );

        const result =
            await window.NativeGps.getCurrentLocation();

        console.log(
            '[NativeGps] HASIL GPS:',
            result
        );

        return result;

    } catch (error) {

        console.error(
            '[NativeGps] ERROR:',
            error
        );

        throw error;
    }
};


// ============================================================
// TEST GPS GATEWAY
// ============================================================

window.testMMapsGPS = async function () {

    console.log(
        '[MMapsGPS] Memulai GPS Gateway...'
    );


    await window.MMapsGPS.start(

        function (location) {

            console.log(
                '[MMapsGPS] DATA GPS:',
                location
            );
        },


        function (error) {

            console.error(
                '[MMapsGPS] ERROR:',
                error
            );
        }
    );
};