import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import ts from 'typescript';

import { openEnumNames } from '../../tool/api/open-enums';
import { HTTP_METHODS, OPENAPI_PATH, parseOpenApi } from '../../tool/api/openapi-spec';
import { readContract } from '../support/contract-files';

import { apiRoutes } from '@/core/api/gen/routes';
import { openEnumValues } from '@/core/api/gen/schema';

const contract = readContract(OPENAPI_PATH);
const readGenerated = (path: string) => readFileSync(resolve(__dirname, '../..', path), 'utf8');

describe('경로 표', () => {
  const idsWhere = (key: 'requiresBearer' | 'requiresAppCheck', value: boolean) =>
    apiRoutes.filter((route) => route[key] === value).map((route) => route.operationId);

  test('계약의 operation이 빠짐없이 한 번씩 있습니다', () => {
    const operationIds = Object.values(parseOpenApi(contract).paths ?? {}).flatMap((path) =>
      HTTP_METHODS.flatMap((method) => path[method]?.operationId ?? []),
    );
    expect(operationIds.length).toBeGreaterThan(0);
    expect(apiRoutes.map((route) => route.operationId).sort()).toEqual(operationIds.sort());
  });

  test('로그인 토큰이 필요한지가 계약과 맞습니다', () => {
    const open = [
      'refreshToken',
      'getAppConfig',
      'createPreview',
      'completeAppleWebLogin',
      'checkHealth',
      'recordQuizParticipation',
      'getQuizStats',
    ];

    expect(idsWhere('requiresBearer', false)).toEqual(expect.arrayContaining(open));
    expect(idsWhere('requiresBearer', true)).toContain('getMe');
  });

  test('App Check가 필요한 operation은 셋입니다', () => {
    expect(idsWhere('requiresAppCheck', true).sort()).toEqual([
      'convertLunarDate',
      'createPreview',
      'getBirthHour',
    ]);
  });
});

describe('열린 enum', () => {
  test('계약의 목록입니다', () => {
    expect(openEnumNames(parseOpenApi(contract))).toEqual([
      'NoticeCode',
      'ShinsalKind',
      'DayVirtueKind',
      'RelationKind',
      'PersonalReading.kind',
      'FocusSlot.reasons',
      'SlotText.variant',
      'Insight.source',
      'ConsentDocument.document',
      'Problem.code',
      'LoginProvider',
      'PurchaseStatus',
      'YongsinMethod',
      'SlotText.reaction',
      'Language',
      'ContentReportStatus',
      'ReportTopicKind',
      'ReportTagKind',
      'ReportTagFamily',
    ]);
    expect(Object.keys(openEnumValues)).toHaveLength(18);
  });

  // 쓰는 곳이 바뀌면 무엇이 늘거나 줄었는지 보여 줍니다.
  test('모르는 값을 견디는 필드입니다', () => {
    expect(tolerantFields(readGenerated('src/core/api/gen/schema.ts')).sort()).toEqual(
      [
        'Notice.code',
        'ShinsalAt.kind',
        'DayVirtue.kind',
        'CalendarDay.dayVirtues',
        'Relation.kind',
        'Relation.suppressedBy',
        'SeunYear.relationsWithNatal',
        'PersonalReading.kind',
        'PersonalReading.shinsal',
        'FocusSlot.reasons',
        'SlotText.variant',
        'Insight.source',
        'ConsentDocument.document',
        'Identity.provider',
        'MergePreviewRequest.provider',
        'Purchase.status',
        'Yongsin.method',
        'SlotText.reaction',
        'Profile.language',
        'ProfileInput.language',
        'ProfilePatch.language',
        'Glossary.lang',
        'ContentReport.status',
        'ContentReportSummary.status',
        'ReportMeeting.kind',
        'ReportTopic.topic',
        'ReportTag.kind',
        'ReportTag.family',
      ].sort(),
    );
  });
});

/** 생성된 `components.schemas`에서 열린 enum을 쓰는 `스키마.필드`를 모두 찾습니다. */
function tolerantFields(source: string): string[] {
  const file = ts.createSourceFile('schema.ts', source, ts.ScriptTarget.Latest, true);
  const components = file.statements.find(
    (node): node is ts.InterfaceDeclaration =>
      ts.isInterfaceDeclaration(node) && node.name.text === 'components',
  );
  const schemas = propertiesOf(components).find((node) => node.name.getText() === 'schemas');
  const definitions = propertiesOf(schemas?.type);

  const openSchemas = definitions
    .filter((node) => !isObject(node) && node.type?.getText().includes('UnknownEnumValue'))
    .map((node) => `components['schemas']['${node.name.getText()}']`);
  const isOpen = (type: string) =>
    type.includes('UnknownEnumValue') || openSchemas.some((name) => type.includes(name));

  return definitions.filter(isObject).flatMap((schema) =>
    propertiesOf(schema.type)
      .filter((field) => isOpen(field.type?.getText() ?? ''))
      .map((field) => `${schema.name.getText()}.${field.name.getText()}`),
  );
}

const isObject = (node: ts.PropertySignature) =>
  node.type !== undefined && ts.isTypeLiteralNode(node.type);

function propertiesOf(node: ts.Node | undefined): ts.PropertySignature[] {
  if (!node || !(ts.isTypeLiteralNode(node) || ts.isInterfaceDeclaration(node))) return [];
  return node.members.filter(ts.isPropertySignature);
}
