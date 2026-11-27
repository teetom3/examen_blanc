// Remplace le client axios par des fonctions simulées (aucun appel réseau pendant les tests)
const apiMock = {
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() },
  getErrorMessage: (err, fallback) =>
    (err && err.response && err.response.data && err.response.data.msg) || fallback,
};
export default apiMock;
