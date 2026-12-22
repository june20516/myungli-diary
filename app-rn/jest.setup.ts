// 시험은 네트워크에 나가지 않습니다. 필요한 응답은 시험이 직접 정합니다.
beforeEach(() => {
  jest.spyOn(globalThis, 'fetch').mockImplementation((input) => {
    const url = input instanceof Request ? input.url : String(input);
    return Promise.reject(new Error(`시험에서 네트워크를 불렀습니다: ${url}`));
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});
