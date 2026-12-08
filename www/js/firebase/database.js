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
    const snap = await dbRef.child("ariketak").get();
    if (!snap.exists()) return [];

    const nodes = snap.val();

    return Object.keys(nodes)
        .filter(id => nodes[id] && typeof nodes[id] === "object")
        .map(id => {
            const a = nodes[id];

            // Si existe galderak, usamos el formato antiguo.
            // Si no, contamos las preguntas del formato nuevo.
            const questions = a.galderak || a;

            const questionIds = Object.keys(questions)
                .filter(key =>
                    /^g\d+$/i.test(key) &&
                    questions[key] &&
                    typeof questions[key] === "object"
                );

            return {
                id: id,
                izena: typeof a.izena === "string" ? a.izena : "",
                mota: a.mota || "mp",
                questionCount: questionIds.length
            };
        })
        .sort((x, y) =>
            x.id.localeCompare(y.id, undefined, { numeric: true })
        );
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

    // Formato antiguo: ariketak/A1/galderak/g01
    // Formato nuevo: ariketak/A17/g01
    const nodes = activity.galderak || activity;

    return Object.keys(nodes)
        .filter(id =>
            /^g\d+$/i.test(id) &&
            nodes[id] &&
            typeof nodes[id] === "object"
        )
        .map(id => ({
            id: id,
            versions: nodes[id]
        }))
        .sort((a, b) =>
            a.id.localeCompare(b.id, undefined, { numeric: true })
        );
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

    await dbRef
        .child(
            "ariketak/" +
            activityId +
            "/" +
            questionId +
            "/" +
            language
        )
        .set(version);
}

async function insertNewQuestionDB_P(
    activityId
) {

    const activity =
        await dbRef
            .child(
                "ariketak/" +
                activityId
            )
            .get();

    let nextNumber = 1;
    if (activity.exists()) {
        const ids =
            Object.keys(
                activity.val()
            );
        const nums =
            ids
            .map(id =>
                parseInt(
                    id.replace(
                        "g",
                        ""
                    ),
                    10
                )
            )
            .filter(
                n => !isNaN(n)
            );
        if (nums.length) {
            nextNumber =
                Math.max(...nums) + 1;
        }
    }
    const questionId =
        "g" +
        String(nextNumber)
            .padStart(2, "0");
    await dbRef
        .child(
            "ariketak/" +
            activityId +
            "/" +
            questionId
        )
        .set({
            eu: {
                mota: "mp",
                enuntziatua: "",
                erantzunak: []
            },
            es: {
                mota: "mp",
                enuntziatua: "",
                erantzunak: []
            }
        });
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

async function addStudentToGroupDB_P(
    groupId,
    studentId
) {

    await dbRef
        .child(
            "taldeak/" +
            groupId +
            "/kideak/" +
            studentId
        )
        .set(true);

}

async function removeStudentFromGroupDB_P(
    groupId,
    studentId
) {

    await dbRef
        .child(
            "taldeak/" +
            groupId +
            "/kideak/" +
            studentId
        )
        .remove();

}

async function insertNewGroupDB_P(irakasleaId) {

    const nodeData = {

        izena: "Talde berria / Grupo Nuevo",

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

async function insertNewActivityDB_P(izena) {
    const snap = await dbRef.child("ariketak").get();
    let max = 0;

    if (snap.exists()) {
        Object.keys(snap.val()).forEach(function (id) {
            const m = id.match(/^A(\d+)$/);
            if (m) max = Math.max(max, parseInt(m[1], 10));
        });
    }

    const activityId = "A" + (max + 1);

    await dbRef.child("ariketak/" + activityId).set({
        izena: izena || "Ariketa berria / Ejercicio nuevo"
    });

    return activityId;
}

async function deleteAriketaDB_P(activityId) {
    await dbRef.child("ariketak/" + activityId).remove();
}