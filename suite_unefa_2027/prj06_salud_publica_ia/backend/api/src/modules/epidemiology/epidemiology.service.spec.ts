import { localEmbedding } from '../../health';
import { EpidemiologyService } from './epidemiology.service';

function nearbyChain(reports: unknown[]) {
  return {
    select: jest.fn().mockReturnValue({
      lean: jest.fn().mockResolvedValue(reports),
    }),
  };
}

describe('EpidemiologyService emergency gate', () => {
  it('escalates red-flag symptoms without storing a location or creating a community report', async () => {
    const reports = { create: jest.fn(), find: jest.fn() };
    const gateway = { publish: jest.fn() };
    const service = new EpidemiologyService(reports as never, gateway as never);

    const result = await service.record({
      symptomCategory: 'otro',
      text: 'Tengo dolor intenso en el pecho',
      coordinates: [-69.674, 11.404],
      parish: 'San Antonio',
    });

    expect(result.emergency).toBe(true);
    expect(result.accepted).toBe(false);
    expect(reports.create).not.toHaveBeenCalled();
    expect(gateway.publish).not.toHaveBeenCalled();
  });
});

describe('EpidemiologyService radar rule', () => {
  const text = 'fiebre y dolor de cabeza';
  const embedding = localEmbedding(text);

  it('publishes an alert at five similar reports inside the 500 m / 24 h window', async () => {
    const reports = {
      create: jest.fn().mockResolvedValue({}),
      find: jest.fn().mockReturnValue(nearbyChain(Array.from({ length: 5 }, () => ({
        embedding,
        parish: 'San Antonio',
        symptomCategory: 'febril',
      })))),
    };
    const gateway = { publish: jest.fn() };
    const service = new EpidemiologyService(reports as never, gateway as never);

    const result = await service.record({
      symptomCategory: 'febril',
      text,
      coordinates: [-69.674, 11.404],
      parish: 'San Antonio',
    });

    expect(result.accepted).toBe(true);
    expect(result.alert).not.toBeNull();
    expect(result.alert?.count).toBe(5);
    expect(gateway.publish).toHaveBeenCalledWith(expect.objectContaining({ count: 5, similarityThreshold: 0.82, radiusMeters: 500 }));
  });

  it('does not publish an alert with four reports', async () => {
    const reports = {
      create: jest.fn().mockResolvedValue({}),
      find: jest.fn().mockReturnValue(nearbyChain(Array.from({ length: 4 }, () => ({
        embedding,
        parish: 'San Antonio',
        symptomCategory: 'febril',
      })))),
    };
    const gateway = { publish: jest.fn() };
    const service = new EpidemiologyService(reports as never, gateway as never);

    const result = await service.record({
      symptomCategory: 'febril',
      text,
      coordinates: [-69.674, 11.404],
      parish: 'San Antonio',
    });

    expect(result.alert).toBeNull();
    expect(gateway.publish).not.toHaveBeenCalled();
  });
});
