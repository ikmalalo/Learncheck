export const getUserPreferences = async (userId) => {
  const res = await fetch(`${import.meta.env.VITE_MOCK_URL}/api/users/${userId}/preferences`);
  const data = await res.json();
  return data.data.preference;
};
