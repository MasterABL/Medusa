plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "com.medusa.personalos"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.medusa.personalos"
        minSdk = 28
        targetSdk = 35
        versionCode = 14
        versionName = "1.8.1"
    }

    signingConfigs {
        create("medusaFixed") {
            val ksPath = System.getenv("MEDUSA_KEYSTORE_PATH")
            val ksPass = System.getenv("MEDUSA_KEYSTORE_PASS")
            if (!ksPath.isNullOrBlank() && !ksPass.isNullOrBlank()) {
                storeFile = file(ksPath)
                storeType = "PKCS12"
                storePassword = ksPass
                keyAlias = "medusa"
                keyPassword = ksPass
                enableV1Signing = true
                enableV2Signing = true
            }
        }
    }

    buildTypes {
        debug {
            val ksPath = System.getenv("MEDUSA_KEYSTORE_PATH")
            if (!ksPath.isNullOrBlank()) {
                signingConfig = signingConfigs.getByName("medusaFixed")
            }
        }
        release {
            val ksPath = System.getenv("MEDUSA_KEYSTORE_PATH")
            if (!ksPath.isNullOrBlank()) {
                signingConfig = signingConfigs.getByName("medusaFixed")
            }
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.7")
    implementation("androidx.activity:activity-compose:1.10.0")
    implementation(platform("androidx.compose:compose-bom:2025.02.00"))
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")

    // Chrome Custom Tabs / TWA para abrir o Medusa PWA em tela cheia sem duplicar UI
    implementation("androidx.browser:browser:1.8.0")

    // Android Health Connect SDK oficial (documentação oficial Google Health Developer MCP)
    implementation("androidx.health.connect:connect-client:1.1.0-rc01")

    // WorkManager para sync periódico de Health Connect e polling de Modo Foco/DND
    implementation("androidx.work:work-runtime-ktx:2.10.0")

    // HTTP client + Coroutines
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")

    // Cofre com Impressão Digital / Biometria oficial do Android
    implementation("androidx.biometric:biometric:1.1.0")
    implementation("androidx.fragment:fragment-ktx:1.8.6")

    testImplementation("junit:junit:4.13.2")
}
