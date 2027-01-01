// Copyright (C) 2026 Erlantz Alonso Santamarina
// Copyright (C) 2026 Irati Zuazo Sixto

async function login() {

    try {

        const email = $("#login-email").val().trim();

        const password = $("#login-password").val();

        // FIREBASE LOGIN
        const firebaseUid =
            await signinFB_P(
                email,
                password
            );

        console.log(
            "Logged in:",
            firebaseUid
        );

        // SUPABASE PROFILE
        const supabaseUid =
            await signinSB_P(
                email,
                password
            );
        
        console.log(
            "Supabase UID:",
            supabaseUid
        );

        let userData = await getUserInfoDB_P(firebaseUid);
        
        if(userData.app_role == "student"){
            alert("Ikasleentzako aplikazioa ez da hau! :(");

            $.mobile.changePage(
                "#page-t-0"
            );

            return(false);
        }

        if (userData.app_role !== "teacher" && userData.app_role !== "student") {
        
            userData = {
                username: userSettings.email.split("@")[0],
                email: userSettings.email,
                app_role: "teacher",
                hizkuntza: "eu",
                pfp: "pfp.jpeg",
                role: "authenticated",
                sbuid: supabaseUid,
                createdAt: Date.now()
            };
        
            await insertNewUserDB_P(
                firebaseUid,
                userData
            );
        
            console.log(
                "Created missing RTDB user:",
                firebaseUid
            );
        }
    
        // LOCAL SESSION
        userSettings.fbuid = firebaseUid;
        userSettings.sbuid = supabaseUid;
        userSettings.email = userData.email;
        userSettings.alias = userData.username;
        userSettings.app_role = userData.app_role;
        userSettings.hizkuntza = userData.hizkuntza;
        userSettings.pfp = "pfp.jpeg";
        userSettings.lastLogin = new Date().toISOString();

        saveSession();
        $.mobile.changePage(
            "#page-t-1"
        );

    }
    catch(error) {

        console.error(error);

        alert(
            t("alert_login_failed") +
            "\n" +
            error.message
        );

    }

}

async function signup() {

    try {

        const email = $("#signup-email").val();
        const password = $("#signup-password").val();
        const alias =
            $("#signup-alias").val();

        // 1. FIREBASE AUTH
        const firebaseUid =
            await signupFB_P(
                email,
                password
            );

        console.log(
            "Firebase UID:",
            firebaseUid
        );

        // 2. SUPABASE PROFILE
        const supabaseUid =
            await signupSB_P(
                email,
                password
            );
        
        console.log(
            "Supabase UID:",
            supabaseUid
        );

        await insertNewUserDB_P(firebaseUid, {
            username:  alias,
            email:     email,
            app_role:  "teacher",
            hizkuntza: "eu",
            pfp:       "",
            role:      "authenticated",
            sbuid: supabaseUid,
            createdAt: Date.now()
        });

        // 3. LOCAL SESSION
        userSettings.fbuid = firebaseUid;
        userSettings.sbuid = supabaseUid;
        userSettings.email = email;
        userSettings.alias = alias;
        userSettings.pfp = "pfp.jpeg";
        userSettings.lastLogin = new Date().toISOString();

        saveSession();

        alert(t("account"));
        $.mobile.changePage("#page-t-1");

    }
    catch(error) {

        console.error(error);

        alert(
            t("alert_error") +
            "\n" +
            error.message
        );
    }

}

//Gordetako login sesio bat erabiltzen saiatzeko.
//Ezin badu, eskuzko login-a egitea eskatuko du.
async function autoLogin_P() {

    try {

        if (!loadSession()) {

            console.log(
                "No saved local session"
            );

            return false;
        }

        const firebaseUid =
            await getCurrentFirebaseUid_P();

        const supabaseUid =
            await getCurrentSupabaseUid_P();

        if (!firebaseUid) {

            console.log(
                "Firebase session missing"
            );

            return false;
        }

        if (!supabaseUid) {

            console.log(
                "Supabase session missing"
            );

            return false;
        }

        const userData =
            await getUserInfoDB_P(
                firebaseUid
            );

        if (!userData) {

            console.log(
                "RTDB user not found"
            );

            return false;
        }

        userSettings.fbuid = firebaseUid;
        userSettings.sbuid = supabaseUid;
        userSettings.email = userData.email;
        userSettings.alias = userData.username;
        userSettings.app_role = userData.app_role;
        userSettings.hizkuntza = userData.hizkuntza;
        userSettings.pfp = userData.pfp || "pfp.jpeg";
        userSettings.lastLogin = new Date().toISOString();

        saveSession();

        console.log(
            "Auto-login successful"
        );

        return true;

    }
    catch(error) {

        console.error(
            "Auto-login failed",
            error
        );

        return false;

    }

}

//Gailuan sesio informazioa gorde
function saveSession() {

    localStorage.setItem(
        "fonkidsTeacherSettings",
        JSON.stringify(userSettings)
    );
}

//Gailuan kargatutako fitxategia ireki
function loadSession() {

    const saved =
        localStorage.getItem(
            "fonkidsTeacherSettings"
        );

    if (!saved) {
        return false;
    }

    try {

        const settings =
            JSON.parse(saved);

        userSettings =
            settings;

        return true;

    } catch(error) {

        console.error(
            "Session load error:",
            error
        );

        return false;
    }
}

// Saioak itxi

async function logout_P() {
    
    await auth.signOut();
    await authSB.signOut();
    localStorage.removeItem(
        "fonkidsTeacherSettings"
    );

    userSettings = {

        fbuid: "",
        sbuid: "",
        alias: "",
        email: "",
        language: "",
        pfp: "pfp.jpeg"
    
    };

}