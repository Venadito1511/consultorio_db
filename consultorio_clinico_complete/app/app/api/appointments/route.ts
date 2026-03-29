
// Sistema de Gestión de Consultorio Clínico
// Creado por: Olman Jafet Vijil
// Appointments API

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth-options'
import { prisma } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const date = searchParams.get('date')
    const status = searchParams.get('status')
    const patientId = searchParams.get('patientId')
    const doctorId = searchParams.get('doctorId')

    let where: any = {}

    // Filter by role
    if (session.user.role === 'PACIENTE') {
      // Patients can only see their own appointments
      const patient = await prisma.patient.findFirst({
        where: { userId: session.user.id }
      })
      if (!patient) {
        return NextResponse.json({ appointments: [] })
      }
      where.patientId = patient.id
    } else if (session.user.role === 'MEDICO') {
      // Doctors can see their own appointments
      where.doctorId = session.user.id
    }
    // ADMIN and ENFERMERO can see all appointments

    // Apply additional filters
    if (date) {
      const startOfDay = new Date(date)
      startOfDay.setHours(0, 0, 0, 0)
      const endOfDay = new Date(date)
      endOfDay.setHours(23, 59, 59, 999)
      
      where.scheduledDate = {
        gte: startOfDay,
        lte: endOfDay
      }
    }

    if (status) {
      where.status = status
    }

    if (patientId) {
      where.patientId = patientId
    }

    if (doctorId) {
      where.doctorId = doctorId
    }

    const appointments = await prisma.appointment.findMany({
      where,
      orderBy: { scheduledDate: 'asc' },
      include: {
        patient: {
          select: {
            id: true,
            fullName: true,
            phone: true,
            email: true
          }
        },
        doctor: {
          select: {
            id: true,
            name: true,
            speciality: true
          }
        }
      }
    })

    return NextResponse.json({ appointments })
  } catch (error) {
    console.error('Get appointments error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.json()
    
    const appointment = await prisma.appointment.create({
      data: {
        ...data,
        createdById: session.user.id
      },
      include: {
        patient: {
          select: {
            id: true,
            fullName: true,
            phone: true,
            email: true
          }
        },
        doctor: {
          select: {
            id: true,
            name: true,
            speciality: true
          }
        }
      }
    })

    return NextResponse.json(appointment, { status: 201 })
  } catch (error) {
    console.error('Create appointment error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
