/**
 * Phosphor 아이콘을 파일마다 불러옵니다. 패키지 대문에서 불러오면 아이콘 1,512개가 모두 번들에 실립니다.
 *
 * 파일별 경로에는 타입 선언이 없고 원본 `.tsx`가 우리 타입 검사를 통과하지 못해 JS로 둡니다. 타입은 `icons.d.ts`에
 * 있고, 목록이 `icon-names.ts`와 같은지는 시험이 확인합니다.
 */
import { ArrowsClockwiseIcon } from 'phosphor-react-native/src/icons/ArrowsClockwise';
import { BellIcon } from 'phosphor-react-native/src/icons/Bell';
import { BellSlashIcon } from 'phosphor-react-native/src/icons/BellSlash';
import { BookOpenTextIcon } from 'phosphor-react-native/src/icons/BookOpenText';
import { CalendarBlankIcon } from 'phosphor-react-native/src/icons/CalendarBlank';
import { CaretDoubleLeftIcon } from 'phosphor-react-native/src/icons/CaretDoubleLeft';
import { CaretDoubleRightIcon } from 'phosphor-react-native/src/icons/CaretDoubleRight';
import { CaretDownIcon } from 'phosphor-react-native/src/icons/CaretDown';
import { CaretLeftIcon } from 'phosphor-react-native/src/icons/CaretLeft';
import { CaretRightIcon } from 'phosphor-react-native/src/icons/CaretRight';
import { CaretUpIcon } from 'phosphor-react-native/src/icons/CaretUp';
import { ChatCircleTextIcon } from 'phosphor-react-native/src/icons/ChatCircleText';
import { ChatTeardropDotsIcon } from 'phosphor-react-native/src/icons/ChatTeardropDots';
import { CheckIcon } from 'phosphor-react-native/src/icons/Check';
import { CheckCircleIcon } from 'phosphor-react-native/src/icons/CheckCircle';
import { ClockIcon } from 'phosphor-react-native/src/icons/Clock';
import { CloudIcon } from 'phosphor-react-native/src/icons/Cloud';
import { CompassIcon } from 'phosphor-react-native/src/icons/Compass';
import { ExportIcon } from 'phosphor-react-native/src/icons/Export';
import { FileTextIcon } from 'phosphor-react-native/src/icons/FileText';
import { GearIcon } from 'phosphor-react-native/src/icons/Gear';
import { GlobeHemisphereEastIcon } from 'phosphor-react-native/src/icons/GlobeHemisphereEast';
import { HashIcon } from 'phosphor-react-native/src/icons/Hash';
import { HeartIcon } from 'phosphor-react-native/src/icons/Heart';
import { KeyIcon } from 'phosphor-react-native/src/icons/Key';
import { LockSimpleIcon } from 'phosphor-react-native/src/icons/LockSimple';
import { MagnifyingGlassIcon } from 'phosphor-react-native/src/icons/MagnifyingGlass';
import { MoonIcon } from 'phosphor-react-native/src/icons/Moon';
import { NotebookIcon } from 'phosphor-react-native/src/icons/Notebook';
import { NotePencilIcon } from 'phosphor-react-native/src/icons/NotePencil';
import { PencilSimpleIcon } from 'phosphor-react-native/src/icons/PencilSimple';
import { PlusIcon } from 'phosphor-react-native/src/icons/Plus';
import { ProhibitIcon } from 'phosphor-react-native/src/icons/Prohibit';
import { ReceiptIcon } from 'phosphor-react-native/src/icons/Receipt';
import { SealCheckIcon } from 'phosphor-react-native/src/icons/SealCheck';
import { SignOutIcon } from 'phosphor-react-native/src/icons/SignOut';
import { SparkleIcon } from 'phosphor-react-native/src/icons/Sparkle';
import { SunIcon } from 'phosphor-react-native/src/icons/Sun';
import { TranslateIcon } from 'phosphor-react-native/src/icons/Translate';
import { TrashIcon } from 'phosphor-react-native/src/icons/Trash';
import { TrayIcon } from 'phosphor-react-native/src/icons/Tray';
import { UserIcon } from 'phosphor-react-native/src/icons/User';
import { UserCircleIcon } from 'phosphor-react-native/src/icons/UserCircle';
import { WarningCircleIcon } from 'phosphor-react-native/src/icons/WarningCircle';
import { WifiSlashIcon } from 'phosphor-react-native/src/icons/WifiSlash';
import { XIcon } from 'phosphor-react-native/src/icons/X';
import { XCircleIcon } from 'phosphor-react-native/src/icons/XCircle';

export const icons = {
  arrowsClockwise: ArrowsClockwiseIcon,
  bell: BellIcon,
  bellSlash: BellSlashIcon,
  bookOpenText: BookOpenTextIcon,
  calendarBlank: CalendarBlankIcon,
  caretDoubleLeft: CaretDoubleLeftIcon,
  caretDoubleRight: CaretDoubleRightIcon,
  caretDown: CaretDownIcon,
  caretLeft: CaretLeftIcon,
  caretRight: CaretRightIcon,
  caretUp: CaretUpIcon,
  chatCircleText: ChatCircleTextIcon,
  chatTeardropDots: ChatTeardropDotsIcon,
  check: CheckIcon,
  checkCircle: CheckCircleIcon,
  clock: ClockIcon,
  cloud: CloudIcon,
  compass: CompassIcon,
  export: ExportIcon,
  fileText: FileTextIcon,
  gear: GearIcon,
  globeHemisphereEast: GlobeHemisphereEastIcon,
  hash: HashIcon,
  heart: HeartIcon,
  key: KeyIcon,
  lockSimple: LockSimpleIcon,
  magnifyingGlass: MagnifyingGlassIcon,
  moon: MoonIcon,
  notePencil: NotePencilIcon,
  notebook: NotebookIcon,
  pencilSimple: PencilSimpleIcon,
  plus: PlusIcon,
  prohibit: ProhibitIcon,
  receipt: ReceiptIcon,
  sealCheck: SealCheckIcon,
  signOut: SignOutIcon,
  sparkle: SparkleIcon,
  sun: SunIcon,
  translate: TranslateIcon,
  trash: TrashIcon,
  tray: TrayIcon,
  user: UserIcon,
  userCircle: UserCircleIcon,
  warningCircle: WarningCircleIcon,
  wifiSlash: WifiSlashIcon,
  x: XIcon,
  xCircle: XCircleIcon,
};
