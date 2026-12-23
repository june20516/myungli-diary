import { Box, story } from '../../story';

import { CitySearchDemo } from './city-search-demo';

export default { title: '입력/city-search' };

export const Filtering = story('쳐서 걸러짐(예: s, lon, zzz)', () => (
  <Box>
    <CitySearchDemo />
  </Box>
));
export const Loading = story('loading(아무 글자)', () => (
  <Box>
    <CitySearchDemo isLoading />
  </Box>
));
export const Saving = story('saving(글자를 치고 줄을 누름)', () => (
  <Box>
    <CitySearchDemo isSaving />
  </Box>
));
