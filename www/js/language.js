/*
 * language.js
 * Hizkuntza-sistema: HTMLko data-i18n atributuak + lang/eu.json eta lang/es.json
 *
 *  data-i18n="gakoa"              -> elementuaren testua
 *  data-i18n-placeholder="gakoa"  -> placeholder atributua
 *  data-i18n-alt="gakoa"          -> alt atributua
 *  JS-ean: t("gakoa")
 */

var strings = {};
var currentLang = localStorage.getItem("lang") || "eu";

function t(key) { return strings[key] || key; }

function applyLanguage() {

    // Actualizar textos
    $("[data-i18n]").each(function () {
        $(this).text(t($(this).attr("data-i18n")));
    });

    // Actualizar placeholders
    $("[data-i18n-placeholder]").each(function () {
        $(this).attr("placeholder",
            t($(this).attr("data-i18n-placeholder")));
    });

    // Actualizar atributos alt
    $("[data-i18n-alt]").each(function () {
        $(this).attr("alt",
            t($(this).attr("data-i18n-alt")));
    });

    // Actualizar selects de jQuery Mobile
    $("select").each(function () {
        var select = $(this);

        if (select.hasClass("ui-select")) {
            select.selectmenu("refresh", true);
        }
    });

    // Actualizar selector de idioma
    $("#lang-select").val(currentLang);

    try {
        $("#lang-select").selectmenu("refresh", true);
    } catch (e) {}
}

function setLanguage(lang, done) {
    $.getJSON("lang/" + lang + ".json")
        .done(function (data) {
            strings = data;
            currentLang = lang;
            localStorage.setItem("lang", lang);
            $("html").attr("lang", lang);
            applyLanguage();
            if (done) done();
        })
        .fail(function () {
            console.error("Ezin da hizkuntza kargatu: " + lang);
        });
}

$(document).on(
    "change",
    "#lang-select",
    async function () {

        const lang =
            $(this).val();

        setLanguage(lang);

        userSettings.hizkuntza =
            lang;

        saveSession();

        try {

            await updateUserDB_P(
                userSettings.uid,
                {
                    hizkuntza: lang
                }
            );

            console.log(
                "Language updated:",
                lang
            );

        }
        catch(error) {

            console.error(
                "Language sync failed:",
                error
            );

        }

    }
);

// Hasieran hizkuntza gordea (edo "eu") kargatu
$(function () {
    setLanguage(currentLang);
});