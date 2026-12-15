/*
 * $Id: database.js Oct 31, 2023 5:40:57 PM tta2627$
 * 
 * Copyright (C) 2023 Maider Huarte Arrayago
 * 
 * This file is part of TTA2627_10_www.zip.
 * 
 * TTA2627_10_www.zip is intended for learning purposes only.
 * 
 * TTA2627_10_www.zip is free software: you can redistribute it and/or modify it under
 * the terms of the GNU General Public License as published by the Free Software
 * Foundation, either version 3 of the License, or (at your option) any later
 * version.
 * 
 * TTA2627_10_www.zip is distributed in the hope that it will be useful, but WITHOUT
 * ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS
 * FOR A PARTICULAR PURPOSE. See the GNU General Public License for more details
 * <http://www.gnu.org/licenses/>.
 */

var dbRef = firebase.database().ref();

function nodeToRegistry(id, nodeData) {
	var registry = { id: id };
	for (let key in nodeData)
		registry[key] = nodeData[key];

	return registry;
}

function nodesToRegistries(nodes) {
	var registries = [];

	for (let id in nodes) {
		var registry = nodeToRegistry(id, nodes[id])
		registries.push(registry);
	}

	return registries;
}

async function getAriketaDB_P(activityId) {
    const queryResult =
        await dbRef
            .child(
                "ariketak/" + activityId
            )
            .get();
    if (!queryResult.exists()) {
        return null;
    }
    return queryResult.val();
}




async function getAriketakDB_P() {
    try {
        const snap = await dbRef.child("ariketak").get();

        if (!snap.exists()) {
            console.log("Firebase: no existe el nodo ariketak.");
            return [];
        }

        const nodes = snap.val();

        console.log("Contenido recibido de Firebase /ariketak:", nodes);

        const ariketak = [];

        for (const id of Object.keys(nodes)) {
            const a = nodes[id];

            if (!a || typeof a !== "object" || Array.isArray(a)) {
                continue;
            }

            // Las preguntas pueden estar dentro de galderak
            // o directamente bajo la actividad (formato antiguo).
            const questions = a.galderak || a;

            const questionIds = Object.keys(questions).filter(key =>
                /^g\d+(?:-\d{8}-\d{6})?$/i.test(key) &&
                questions[key] &&
                typeof questions[key] === "object"
            );

            ariketak.push({
                id: id,
                izena: typeof a.izena === "string" ? a.izena : "",
                mota: a.mota || "mp",
                questionCount: questionIds.length
            });
        }

        ariketak.sort((x, y) =>
            x.id.localeCompare(y.id, undefined, { numeric: true })
        );

        console.log("Actividades preparadas para mostrar:", ariketak);

        return ariketak;

    } catch (error) {
        console.error("Error leyendo /ariketak en Firebase:", error);
        throw error;
    }
}


async function updateAriketaDB_P(
    activityId,
    changes
) {

    await dbRef
        .child(
            "ariketak/" +
            activityId
        )
        .update(changes);

}


async function getGalderakDB_P(activityId) {
    const activitySnap = await dbRef
        .child("ariketak/" + activityId)
        .get();

    if (!activitySnap.exists()) return [];

    const activity = activitySnap.val();
    const nodes = activity.galderak || activity;

    return Object.keys(nodes)
        .filter(id =>
            /^g\d+(?:-\d{8}-\d{6})?$/i.test(id) &&
            nodes[id] &&
            typeof nodes[id] === "object"
        )
        .map(id => ({
            id: id,
            versions: nodes[id]
        }))
        .sort((a, b) => {
            const numA = parseInt(a.id.match(/^g(\d+)/i)[1], 10);
            const numB = parseInt(b.id.match(/^g(\d+)/i)[1], 10);

            if (numA !== numB) return numA - numB;

            return a.id.localeCompare(b.id);
        });
}



async function getGalderaDB_P(activityId, questionId) {
    const activitySnap = await dbRef
        .child("ariketak/" + activityId)
        .get();

    if (!activitySnap.exists()) return {};

    const activity = activitySnap.val();

    // Preferimos la pregunta antigua si existe.
    if (
        activity.galderak &&
        activity.galderak[questionId]
    ) {
        return activity.galderak[questionId];
    }

    // Si no, usamos el formato nuevo.
    if (activity[questionId]) {
        return activity[questionId];
    }

    return {};
}


async function saveGalderaVersionDB_P(
    activityId,
    questionId,
    language,
    version
) {

    console.log(
        "saveGalderaVersionDB_P:",
        activityId,
        questionId,
        language
    );

    await dbRef.child(
        "ariketak/" + activityId + "/galderak/" + questionId + "/" + language
    )
        .set(version);
}


async function insertNewQuestionDB_P(activityId) {
    const activitySnap = await dbRef
        .child("ariketak/" + activityId)
        .get();

    if (!activitySnap.exists()) {
        throw new Error(
            t("error_activity_not_found").replace("{activityId}", activityId)
        );
    }

    const activity = activitySnap.val();
    const mota = activity.mota || "mp";

    // Las preguntas nuevas se crean dentro de galderak.
    const questions = activity.galderak || {};

    const nums = Object.keys(questions)
        .map(id => {
            const m = id.match(/^g(\d+)/i);
            return m ? parseInt(m[1], 10) : NaN;
        })
        .filter(n => !isNaN(n));
        
    const nextNumber = nums.length
        ? Math.max(...nums) + 1
        : 1;

    const now = new Date();

    const timestamp =
        now.getFullYear() +
        String(now.getMonth() + 1).padStart(2, "0") +
        String(now.getDate()).padStart(2, "0") +
        "-" +
        String(now.getHours()).padStart(2, "0") +
        String(now.getMinutes()).padStart(2, "0") +
        String(now.getSeconds()).padStart(2, "0");
    
    const questionId =
        "g" + String(nextNumber).padStart(2, "0") +
        "-" + timestamp;

    const emptyVersion = {
        enuntziatua: "",
        mota: mota
    };

    const fullQuestion = {
        es: { ...emptyVersion },
        eu: { ...emptyVersion }
    };

    await dbRef
        .child("ariketak/" + activityId + "/galderak/" + questionId)
        .set(fullQuestion);

    return questionId;
}





async function getTaldeakDB_P() {
    const queryResult =
        await dbRef
        .child("taldeak")
        .get();

    let registries = [];

    if (queryResult.exists()) {

        registries =
            nodesToRegistries(
                queryResult.val()
            );

    }

    return registries;
}

async function getIkasleGuztiakDB_P() {

    const queryResult =
        await dbRef
        .child("users")
        .get();

    let registries = [];

    if (queryResult.exists()) {

        registries =
            nodesToRegistries(
                queryResult.val()
            );

    }

    return registries.filter(
        u =>
        u.app_role === "student"
    );

}

async function getIkasleakTaldeArabera(groupId) {

    const queryResult =
        await dbRef
        .child("taldeak/" + groupId)
        .get();

    if (!queryResult.exists()) {

        return [];

    }

    const taldea =
        queryResult.val();

    const memberIds =
        Object.keys(
            taldea.kideak || {}
        );

    const students = [];

    for (const uid of memberIds) {

        const user =
            await getUserInfoDB_P(uid);

        students.push(user);

    }

    return students;

}

//Emandako taldetik KANPO dauden ikasleak lortzeko
async function getKanpokoIkasleakDB_P(groupId) {
    const queryResult =
        await dbRef
        .child("taldeak/" + groupId)
        .get();
    if (!queryResult.exists()) {
        return [];

    }

    const taldea =
        queryResult.val();

    const currentMembers =
        Object.keys(
            taldea.kideak || {}
        );

    const allStudents =
        await getIkasleGuztiakDB_P();

    return allStudents.filter(

        s =>
        !currentMembers.includes(
            s.id
        )
    );
}

async function insertNewUserDB_P(pk, nodeData) {
	console.log("insertNewUserDB_P nodeData: " + JSON.stringify(nodeData, null, "\t\t"));

	await dbRef.child("users/" + pk).set(nodeData);

	var	registry = nodeToRegistry(pk, nodeData);
	return registry;
}

async function insertNewUserDB_P0(nodeData, password) {
	console.log("insertNewUserDB_P nodeData: " + JSON.stringify(nodeData, null, "\t\t"));

	var registry = { id: 0 };
	var queryResult = await dbRef.child("users").orderByChild("alias").equalTo(nodeData.alias).get();
	if (!queryResult.exists()) {
		var authUser = await signup_P(nodeData.email, password);

		var pk = authUser.user.uid;
		await dbRef.child("users/" + pk).set(nodeData);
		registry = nodeToRegistry(pk, nodeData);
	}
	else
		throw "Alias already in use";

	return registry;
}

async function getUserInfoDB_P(pk) {
	console.log("getUserInfoDB_P pk:" + pk);

	var queryResult = await dbRef.child("users/" + pk).get();

	var registry = { id: 0 };
	if (queryResult.exists()) {
		var nodeData = queryResult.val();
		registry = nodeToRegistry(pk, nodeData);
	}

	console.log("	registry: " + JSON.stringify(registry, null, "\t\t"));

	return registry;
}

//Erabiltzaile informazioa eraldatzeko (argazkia, izena, lengoaia...)
async function updateUserDB_P(pk, changes) {

    console.log(
        "updateUserDB_P pk: " +
        pk +
        ", changes: " +
        JSON.stringify(changes, null, "\t")
    );

    await dbRef.child(
        "users/" + pk
    ).update(changes);

}

//Ikasle bat taldera gehitzeko
async function addStudentToGroupDB_P(groupId, studentId) {

    await dbRef
        .child("taldeak/" + groupId + "/kideak/" + studentId)
        .set(true);

}
//Ikasle bat taldetik kentzeko
async function removeStudentFromGroupDB_P(groupId, studentId) {

    await dbRef
        .child("taldeak/" + groupId + "/kideak/" + studentId)
        .remove();

}

//Talde bat gehitzeko
async function insertNewGroupDB_P(irakasleaId) {

    const nodeData = {

        izena: t("default_new_group"),

        ikasturtea: "2026-2027",

        irakasleaId: irakasleaId,

        kideak: {}

    };

    const pk =
        await dbRef
            .child("taldeak")
            .push(nodeData)
            .key;

    return nodeToRegistry(
        pk,
        nodeData
    );

}

//Talde bat kentzeko
async function deleteGroupDB_P(groupId) {

    console.log(
        "deleteGroupDB_P:",
        groupId
    );

    await dbRef
        .child(
            "taldeak/" + groupId
        )
        .remove();

}

//Talde bat eraldatzeko (izena, gehien bat)
async function updateGroupDB_P(
    pk,
    changes
) {

    await dbRef
        .child(
            "taldeak/" + pk
        )
        .update(changes);

}

//Ariketa bat gehitzeko
async function insertNewActivityDB_P(izena, mota) {

    const snap = await dbRef.child("ariketak").get();

    let max = 0;

    if (snap.exists()) {

        Object.keys(snap.val()).forEach(function(id) {

            const m = id.match(/^A(\d+)$/);

            if (m) {
                max = Math.max(max, parseInt(m[1], 10));
            }

        });

    }

    const activityId = "A" + (max + 1);

    await dbRef.child("ariketak/" + activityId).set({

        izena: izena || t("default_new_activity"),

        mota: mota || "mp"

    });

    return activityId;
}

//Ariketa bat kentzeko
async function deleteAriketaDB_P(activityId) {
    await dbRef.child("ariketak/" + activityId).remove();
}

//Galdera bat kentzeko
async function deleteGalderaDB_P(activityId, questionId) {
    await dbRef
        .child("ariketak/" + activityId + "/galderak/" + questionId)
        .remove();
}