import {
  db,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
} from './firebase'

// SIMULATION RUNS
export async function saveSimulationRun(userId, runData) {
  const runsRef = collection(db, 'simulation_runs')
  const newDoc = {
    owner: userId,
    location: runData.location,
    disease: runData.disease,
    population: Number(runData.population),
    initial_infected: Number(runData.initial_infected || 1),
    initial_exposed: Number(runData.initial_exposed || 0),
    days: Number(runData.days),
    beta: Number(runData.beta),
    gamma: Number(runData.gamma),
    sigma: Number(runData.sigma),
    mu: Number(runData.mu),
    vaccination_rate: Number(runData.vaccination_rate || 0),
    weather_amplitude: Number(runData.weather_amplitude || 0),
    campus_area_m2: runData.campus_area_m2 ? Number(runData.campus_area_m2) : null,
    density_modifier: runData.density_modifier ? Number(runData.density_modifier) : null,
    effective_beta: runData.effective_beta ? Number(runData.effective_beta) : null,
    method: runData.method || 'rk4',
    r0: runData.r0 ? Number(runData.r0) : null,
    peak_infected: runData.peak_infected ? Number(runData.peak_infected) : null,
    total_deaths: runData.total_deaths ? Number(runData.total_deaths) : null,
    results_json: runData.results_json || runData,
    created_at: new Date().toISOString(),
  }
  const ref = await addDoc(runsRef, newDoc)
  return { id: ref.id, ...newDoc }
}

export async function getUserSimulationRuns(userId, isAdmin = false) {
  try {
    const runsRef = collection(db, 'simulation_runs')
    let q
    if (isAdmin) {
      q = query(runsRef, orderBy('created_at', 'desc'))
    } else {
      q = query(runsRef, where('owner', '==', userId), orderBy('created_at', 'desc'))
    }
    const snapshot = await getDocs(q)
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))
  } catch (err) {
    // If indexing is needed or fallback
    const runsRef = collection(db, 'simulation_runs')
    const snapshot = await getDocs(runsRef)
    const all = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))
    return all
      .filter((r) => isAdmin || r.owner === userId)
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
  }
}

export async function getSimulationRunById(id) {
  const docRef = doc(db, 'simulation_runs', id)
  const snap = await getDoc(docRef)
  if (!snap.exists()) return null
  return { id: snap.id, ...snap.data() }
}

export async function deleteSimulationRun(id) {
  const docRef = doc(db, 'simulation_runs', id)
  await deleteDoc(docRef)
}

// PRODUCT KEYS
export async function getProductKeys() {
  const keysRef = collection(db, 'product_keys')
  const snap = await getDocs(keysRef)
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
}

export async function createProductKey(keyData) {
  const keysRef = collection(db, 'product_keys')
  const newKey = {
    code: keyData.code.trim().toUpperCase(),
    price_zmw: Number(keyData.price_zmw || 550),
    duration_days: Number(keyData.duration_days || 365),
    is_used: false,
    used_by: null,
    used_at: null,
    note: keyData.note || '',
    created_at: new Date().toISOString(),
  }
  const ref = await addDoc(keysRef, newKey)
  return { id: ref.id, ...newKey }
}

export async function redeemProductKey(userId, keyCode) {
  const cleanCode = keyCode.trim().toUpperCase()
  const keysRef = collection(db, 'product_keys')
  const q = query(keysRef, where('code', '==', cleanCode))
  const snap = await getDocs(q)

  if (snap.empty) {
    return { success: false, message: 'That product key was not found.' }
  }

  const keyDoc = snap.docs[0]
  const key = keyDoc.data()

  if (key.is_used) {
    return { success: false, message: 'That product key has already been used.' }
  }

  // Get current profile
  const profileRef = doc(db, 'profiles', userId)
  const profileSnap = await getDoc(profileRef)
  const currentExpiry = profileSnap.exists() ? profileSnap.data().subscription_expiry : null

  let newExpiry
  const days = key.duration_days || 365
  if (currentExpiry && new Date(currentExpiry) > new Date()) {
    newExpiry = new Date(new Date(currentExpiry).getTime() + days * 86400000).toISOString()
  } else {
    newExpiry = new Date(Date.now() + days * 86400000).toISOString()
  }

  // Mark key used
  await updateDoc(doc(db, 'product_keys', keyDoc.id), {
    is_used: true,
    used_by: userId,
    used_at: new Date().toISOString(),
  })

  // Update profile
  await updateDoc(profileRef, {
    subscription_expiry: newExpiry,
    activated_key_id: keyDoc.id,
    updated_at: new Date().toISOString(),
  })

  return { success: true, message: 'Key redeemed — subscription extended.', new_expiry: newExpiry }
}

// PROFILES (ADMIN)
export async function getAllProfiles() {
  const profilesRef = collection(db, 'profiles')
  const snap = await getDocs(profilesRef)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export async function updateProfileAdmin(userId, updates) {
  const profileRef = doc(db, 'profiles', userId)
  await updateDoc(profileRef, { ...updates, updated_at: new Date().toISOString() })
}

// SUPPORT TICKETS
export async function getSupportThreads(userId, isAdmin = false) {
  const threadsRef = collection(db, 'support_threads')
  const snap = await getDocs(threadsRef)
  const all = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
  return all
    .filter((t) => isAdmin || t.user_id === userId)
    .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
}

export async function createSupportThread(userId, subject, category, initialMessage, userEmail) {
  const threadsRef = collection(db, 'support_threads')
  const newThread = {
    user_id: userId,
    user_email: userEmail || '',
    subject,
    category: category || 'General',
    status: 'open',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
  const tRef = await addDoc(threadsRef, newThread)

  // Add initial message
  const msgsRef = collection(db, 'support_messages')
  await addDoc(msgsRef, {
    thread_id: tRef.id,
    sender: userId,
    sender_email: userEmail || '',
    body: initialMessage,
    created_at: new Date().toISOString(),
  })

  return { id: tRef.id, ...newThread }
}

export async function getSupportMessages(threadId) {
  const msgsRef = collection(db, 'support_messages')
  const snap = await getDocs(msgsRef)
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((m) => m.thread_id === threadId)
    .sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0))
}

export async function addSupportMessage(threadId, senderId, body, senderEmail) {
  const msgsRef = collection(db, 'support_messages')
  const newMsg = {
    thread_id: threadId,
    sender: senderId,
    sender_email: senderEmail || '',
    body,
    created_at: new Date().toISOString(),
  }
  const ref = await addDoc(msgsRef, newMsg)

  // Update thread's updated_at
  await updateDoc(doc(db, 'support_threads', threadId), {
    updated_at: new Date().toISOString(),
  })

  return { id: ref.id, ...newMsg }
}

export async function updateSupportThreadStatus(threadId, status) {
  const threadRef = doc(db, 'support_threads', threadId)
  await updateDoc(threadRef, { status, updated_at: new Date().toISOString() })
}

// MOCK PAYMENTS & BILLING
export async function createMockPayment(paymentData) {
  const paymentsRef = collection(db, 'mock_payments')
  const newPay = {
    ...paymentData,
    created_at: new Date().toISOString(),
  }
  const ref = await addDoc(paymentsRef, newPay)
  return { id: ref.id, ...newPay }
}

export async function submitPaymentRecord(paymentData) {
  return createMockPayment(paymentData)
}

export async function activateUserSubscription(userId, days = 365) {
  if (!userId) return
  const profileRef = doc(db, 'profiles', userId)
  const profileSnap = await getDoc(profileRef)
  const currentExpiry = profileSnap.exists() ? profileSnap.data().subscription_expiry : null

  let newExpiry
  if (currentExpiry && new Date(currentExpiry) > new Date()) {
    newExpiry = new Date(new Date(currentExpiry).getTime() + days * 86400000).toISOString()
  } else {
    newExpiry = new Date(Date.now() + days * 86400000).toISOString()
  }

  await updateDoc(profileRef, {
    subscription_expiry: newExpiry,
    updated_at: new Date().toISOString(),
  })
  return newExpiry
}
