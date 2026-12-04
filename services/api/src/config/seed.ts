import { BuildingModel } from '../models/building.model.js';
import { EntranceModel } from '../models/entrance.model.js';
import { EventModel } from '../models/event.model.js';
import { FacilityModel } from '../models/facility.model.js';
import { PedestrianNodeModel } from '../models/pedestrian-node.model.js';
import { PedestrianEdgeModel } from '../models/pedestrian-edge.model.js';
import {
  FacilityCategory,
  LocationVerificationStatus,
  EventStatus,
  EventVisibility,
} from '@campusnav/shared';
import { logger } from '../utils/logger.js';

export async function seedInitialDatabaseIfEmpty(): Promise<void> {
  try {
    const buildingCount = await BuildingModel.countDocuments();
    if (buildingCount === 0) {
      logger.info('Database empty. Seeding initial synthetic test fixtures for development...');

      // 1. Seed Buildings
      await BuildingModel.create([
        {
          id: 'bldg-cspit-001',
          name: 'Chandubhai S Patel Institute of Technology (CSPIT)',
          code: 'CSPIT',
          description:
            'Faculty of Technology & Engineering building housing CSE, IT, EC, Civil, and Mechanical.',
          coordinates: [72.8205, 22.5996],
          exteriorEntranceIds: ['ent-cspit-main'],
          departmentNames: [
            'Computer Science & Engineering',
            'Information Technology',
            'Electronics & Communication',
          ],
          verificationStatus: LocationVerificationStatus.VERIFIED,
          source: 'SYNTHETIC_TEST_FIXTURE',
          isActive: true,
          textualGuidance: 'Main North Campus Academic Block.',
        },
        {
          id: 'bldg-depstar-001',
          name: 'Devang Patel Institute of Advance Technology and Research (DEPSTAR)',
          code: 'DEPSTAR',
          description: 'Advanced computing and artificial intelligence research building.',
          coordinates: [72.822, 22.601],
          exteriorEntranceIds: [],
          departmentNames: ['Computer Science & Engineering', 'Information Technology'],
          verificationStatus: LocationVerificationStatus.UNVERIFIED,
          source: 'SYNTHETIC_TEST_FIXTURE',
          isActive: true,
          textualGuidance: 'East Academic Zone.',
        },
      ]);

      // 2. Seed Entrance
      await EntranceModel.create({
        id: 'ent-cspit-main',
        buildingId: 'bldg-cspit-001',
        name: 'CSPIT Main Portico Entrance',
        coordinates: [72.8206, 22.5997],
        isPedestrianAccessible: true,
        isAccessibilityCompatible: true,
        verificationStatus: LocationVerificationStatus.VERIFIED,
        source: 'SYNTHETIC_TEST_FIXTURE',
        isActive: true,
      });

      // 3. Seed Pedestrian Nodes & Edges
      await PedestrianNodeModel.create([
        {
          id: 'node-origin-001',
          coordinates: [72.82, 22.59],
          connectedEdgeIds: ['edge-path-001'],
          verificationStatus: LocationVerificationStatus.VERIFIED,
          source: 'SYNTHETIC_TEST_FIXTURE',
          isActive: true,
        },
        {
          id: 'node-cspit-portico',
          coordinates: [72.8206, 22.5997],
          connectedEdgeIds: ['edge-path-001'],
          associatedEntranceId: 'ent-cspit-main',
          associatedBuildingId: 'bldg-cspit-001',
          verificationStatus: LocationVerificationStatus.VERIFIED,
          source: 'SYNTHETIC_TEST_FIXTURE',
          isActive: true,
        },
      ]);

      await PedestrianEdgeModel.create([
        {
          id: 'edge-path-001',
          startNodeId: 'node-origin-001',
          endNodeId: 'node-cspit-portico',
          geometry: [
            [72.82, 22.59],
            [72.8206, 22.5997],
          ],
          distanceMeters: 65.0,
          isAccessible: true,
          surfaceType: 'Paved Tile',
          verificationStatus: LocationVerificationStatus.VERIFIED,
          source: 'SYNTHETIC_TEST_FIXTURE',
          isActive: true,
        },
      ]);

      // 4. Seed Events
      await EventModel.create([
        {
          id: 'evt-techfest-2026',
          title: 'CHARUSAT Annual TechFest 2026',
          description:
            'University-wide technical innovation symposium featuring coding hackathons, robotics challenges, and keynote tech talks.',
          organizer: 'CSPIT Student Council & IEEE Branch',
          startAt: new Date(Date.now() + 86400000), // tomorrow
          endAt: new Date(Date.now() + 86400000 + 28800000),
          locationId: 'bldg-cspit-001',
          status: EventStatus.PUBLISHED,
          visibility: EventVisibility.PUBLIC,
          createdBy: 'system-admin',
          isActive: true,
        },
      ]);
    }

    const facilityCount = await FacilityModel.countDocuments();
    if (facilityCount === 0) {
      logger.info('Seeding synthetic directory facilities...');
      await FacilityModel.create([
        {
          id: 'fac-cspit-ce-lab',
          name: 'Computer Engineering Department & AI Lab',
          shortName: 'CE & AI Lab',
          code: 'CSPIT-CE',
          category: FacilityCategory.LAB,
          description:
            'High-performance GPU cluster lab, embedded systems development workstations, and AI research stations.',
          departments: ['Computer Science & Engineering', 'Artificial Intelligence'],
          facilities: ['GPU Computing Cluster', 'Embedded Systems Bench', 'Robotics Arena'],
          amenities: [
            'Wi-Fi',
            'Air Conditioning',
            'Smart Whiteboard',
            'Power Outlets at Workstations',
          ],
          contactInfo: {
            email: 'ce.cspit@charusat.ac.in',
            phone: '+91 2697 265111',
            officeHours: '09:00 - 17:00 (Mon-Fri)',
            website: 'https://charusat.ac.in/cspit/ce',
          },
          textualGuidance: '2nd Floor, West Wing of CSPIT Building.',
          buildingId: 'bldg-cspit-001',
          source: 'SYNTHETIC_TEST_FIXTURE',
          verificationStatus: LocationVerificationStatus.VERIFIED,
          isActive: true,
        },
        {
          id: 'fac-central-library',
          name: 'Knowledge Resource Centre (Central Library)',
          shortName: 'Central Library',
          code: 'KRC-LIB',
          category: FacilityCategory.LIBRARY,
          description:
            'Main university library housing 50,000+ volumes, IEEE digital access journals, quiet reading zones, and group discussion rooms.',
          departments: ['Library Administration'],
          facilities: [
            'Digital Library Zone',
            'Silent Reading Hall',
            'Journal Archives',
            'Discussion Rooms',
          ],
          amenities: [
            'High-speed Wi-Fi',
            'Silent Study Cubicles',
            'Restrooms',
            'RO Drinking Water',
            'Printing Station',
          ],
          contactInfo: {
            email: 'library@charusat.ac.in',
            phone: '+91 2697 265050',
            officeHours: '08:30 - 20:00 (Mon-Sat)',
          },
          textualGuidance: 'Ground and 1st Floors, Central Library Block.',
          buildingId: 'bldg-cspit-001',
          source: 'SYNTHETIC_TEST_FIXTURE',
          verificationStatus: LocationVerificationStatus.VERIFIED,
          isActive: true,
        },
        {
          id: 'fac-campus-food-court',
          name: 'University Food Court & Student Canteen',
          shortName: 'Campus Canteen',
          code: 'FOOD-COURT',
          category: FacilityCategory.CANTEEN,
          description:
            'Central dining hub offering fresh vegetarian meals, hot beverages, refreshments, and snacks for students and faculty.',
          departments: [],
          facilities: ['Meal Counter', 'Juice & Coffee Bar', 'Outdoor Patio Seating'],
          amenities: [
            'Outdoor Seating',
            'Digital UPI Payments',
            'RO Water Station',
            'Handwash Area',
          ],
          contactInfo: {
            officeHours: '07:30 - 19:30 (Daily)',
          },
          textualGuidance: 'Located adjacent to Central Lawn and Sports Pavilion.',
          source: 'SYNTHETIC_TEST_FIXTURE',
          verificationStatus: LocationVerificationStatus.UNVERIFIED,
          isActive: true,
        },
        {
          id: 'fac-sports-pavilion',
          name: 'University Sports Complex & Gymnasium',
          shortName: 'Sports Pavilion',
          code: 'SPORT-01',
          category: FacilityCategory.SPORTS,
          description:
            'Comprehensive sports pavilion with indoor badminton courts, table tennis, fully equipped gym, and athletic grounds.',
          departments: ['Physical Education & Sports'],
          facilities: [
            'Indoor Badminton Court',
            'Fitness Gym',
            'Table Tennis Arena',
            'Cricket Ground',
          ],
          amenities: ['Changing Rooms', 'Showers', 'Lockers', 'First Aid Center'],
          contactInfo: {
            email: 'sports@charusat.ac.in',
            officeHours: '06:00 - 09:00 & 16:30 - 20:00 (Daily)',
          },
          textualGuidance: 'South Campus Sports Arena.',
          source: 'SYNTHETIC_TEST_FIXTURE',
          verificationStatus: LocationVerificationStatus.UNVERIFIED,
          isActive: true,
        },
        {
          id: 'fac-depstar-research-lab',
          name: 'DEPSTAR Cloud & Data Analytics Research Lab',
          shortName: 'Data Analytics Lab',
          code: 'DEPSTAR-DA',
          category: FacilityCategory.LAB,
          description:
            'Specialized lab for big data analytics, distributed cloud computing, and cybersecurity research.',
          departments: ['DEPSTAR Computer Engineering'],
          facilities: ['Cloud Server Rack', 'Dual-Monitor Workstations'],
          amenities: ['Wi-Fi', 'Air Conditioning'],
          textualGuidance: '3rd Floor, DEPSTAR Building.',
          buildingId: 'bldg-depstar-001',
          source: 'SYNTHETIC_TEST_FIXTURE',
          verificationStatus: LocationVerificationStatus.UNVERIFIED,
          isActive: true,
        },
      ]);
      logger.info('Directory facilities seeded successfully.');
    }
  } catch (error) {
    logger.warn('Seed operation skipped or failed:', error);
  }
}
