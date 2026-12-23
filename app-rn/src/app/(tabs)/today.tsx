import { UpdateRecommendPrompt } from '@/shell/entry/update-recommend-prompt';
import { PlaceholderScreen } from '@/shell/placeholder-screen';

export default function TodayRoute() {
  return (
    <>
      <UpdateRecommendPrompt />
      <PlaceholderScreen id="today" />
    </>
  );
}
