/* Admin-only streak editor. Admin status is decided by the is_study_admin() RPC, never by the browser. */
window.AdminTools = (() => {
  const MAX_STREAK = 9999;
  let busy = false;
  const currentId = () => window.CloudSave?.getUser()?.id || null;
  const show = value => {
    const button = document.getElementById('admin-streak-btn');
    if (button) button.hidden = !value;
  };
  async function isAdmin(id) {
    if (!id) return false;
    const { data, error } = await window.CloudSave.getClient().rpc('is_study_admin');
    if (error) throw error;
    return data === true && currentId() === id;
  }
  async function refresh() {
    const id = currentId();
    show(false);
    try {
      const allowed = await isAdmin(id);
      if (currentId() === id) show(allowed);
    } catch { /* Offline or migration not applied: keep the button hidden. */ }
  }
  async function setStreak() {
    if (busy) return;
    busy = true;
    try {
      const id = currentId();
      if (!await isAdmin(id)) { show(false); alert('Chỉ admin mới dùng được chức năng này.'); return; }
      checkDailyStreak();
      const answer = prompt(`Streak hiện tại: ${state.streak} ngày. Nhập tổng số ngày mới (1–${MAX_STREAK}):`, state.streak || 1);
      if (answer === null) return;
      const value = Number(answer.trim());
      if (!Number.isInteger(value) || value < 1 || value > MAX_STREAK) { alert(`Hãy nhập số nguyên từ 1 đến ${MAX_STREAK}.`); return; }
      // A broken chain needs yesterday covered, otherwise the next check resets it again.
      if (!(state.streak > 0)) {
        state.streakProtectedThrough = new Date((streakDayNumber(getQuestDay()) - 1) * 86400000).toISOString().slice(0, 10);
      }
      addLog(`👑 Admin chỉnh streak: ${state.streak} → ${value} ngày.`);
      state.streak = value;
      saveGameState();
      renderHUD();
      const synced = await window.CloudSave.flush();
      alert(synced ? `Đã đặt streak ${value} ngày và đồng bộ cloud.` : `Đã đặt streak ${value} ngày trên máy, nhưng chưa lên cloud.`);
    } catch (error) {
      console.error('Admin streak:', error);
      alert('Chưa xác nhận được quyền admin. Kiểm tra kết nối rồi thử lại.');
    } finally { busy = false; }
  }
  return { refresh, setStreak };
})();
